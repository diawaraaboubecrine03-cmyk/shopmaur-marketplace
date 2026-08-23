require("dotenv").config();
const express=require("express"), path=require("path"), crypto=require("crypto"), {createClient}=require("@supabase/supabase-js");
const app=express();
const admin=createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SECRET_KEY,{auth:{persistSession:false}});
const MOOSYL_API=process.env.MOOSYL_API_URL||"https://api.moosyl.com";

app.use("/api/payments/webhook", express.raw({type:"application/json"}));
app.use(express.json());
app.use(express.static(path.join(__dirname,"public")));

async function auth(req,res,next){
  try{
    const token=(req.headers.authorization||"").replace(/^Bearer\s+/,"");
    if(!token)return res.status(401).json({error:"Connexion requise"});
    const {data:{user},error}=await admin.auth.getUser(token);
    if(error||!user)return res.status(401).json({error:"Session invalide"});
    const {data:profile}=await admin.from("profiles").select("*").eq("id",user.id).single();
    req.user=user;req.profile=profile;next();
  }catch(e){res.status(401).json({error:"Session invalide"});}
}
async function moosyl(pathname,body){
  const r=await fetch(MOOSYL_API+pathname,{method:"POST",headers:{"Authorization":process.env.MOOSYL_SECRET_KEY,"Content-Type":"application/json"},body:JSON.stringify(body)});
  const text=await r.text();let data;try{data=JSON.parse(text)}catch{data={raw:text}};
  if(!r.ok)throw new Error(data?.message||data?.error||`Moosyl HTTP ${r.status}`);
  return data;
}

app.get("/api/config",(req,res)=>res.json({supabaseUrl:process.env.SUPABASE_URL||"",supabaseAnonKey:process.env.SUPABASE_ANON_KEY||""}));
app.get("/api/products",async(req,res)=>{const {data,error}=await admin.from("products").select("id,name,price,category,emoji,seller_id,created_at").eq("active",true).order("created_at",{ascending:false});if(error)return res.status(500).json({error:error.message});res.json(data||[])});
app.get("/api/me",auth,(req,res)=>res.json({user:{id:req.user.id,email:req.user.email},profile:req.profile}));

app.post("/api/products",auth,async(req,res)=>{
  if(req.profile?.role!=="seller")return res.status(403).json({error:"Compte vendeur requis"});
  const {name,price,category,emoji="🛍️"}=req.body;
  const {data,error}=await admin.from("products").insert({name,price:Number(price),category,emoji,seller_id:req.user.id}).select().single();
  if(error)return res.status(400).json({error:error.message});res.json(data);
});

app.get("/api/seller/dashboard",auth,async(req,res)=>{
  if(req.profile?.role!=="seller")return res.status(403).json({error:"Compte vendeur requis"});
  const {data:products,error:pErr}=await admin.from("products").select("id,name,price,category,active,created_at").eq("seller_id",req.user.id).order("created_at",{ascending:false});
  if(pErr)return res.status(500).json({error:pErr.message});
  res.json({products:products||[],stats:{products:(products||[]).length,sales:0,revenue:0}});
});

app.post("/api/orders",auth,async(req,res)=>{
  try{
    const {items,total,paymentMethod,phoneNumber}=req.body;
    if(!items?.length||!total)return res.status(400).json({error:"Commande invalide"});
    const serverTotal=items.reduce((s,x)=>s+Number(x.price)*Number(x.quantity||1),0);
    if(Math.round(serverTotal)!==Math.round(Number(total)))return res.status(400).json({error:"Montant de commande invalide"});
    const {data:order,error}=await admin.from("orders").insert({customer_id:req.user.id,total:serverTotal,payment_method:paymentMethod,status:"pending"}).select().single();
    if(error)throw new Error(error.message);
    const rows=items.map(x=>({order_id:order.id,product_id:x.id,quantity:x.quantity||1,unit_price:x.price}));
    const {error:e2}=await admin.from("order_items").insert(rows);if(e2)throw new Error(e2.message);

    if(paymentMethod!=="moosyl")return res.json({order,payment:{mode:"demo",message:"Commande enregistrée en mode démo."}});
    if(!process.env.MOOSYL_SECRET_KEY) return res.status(503).json({error:"Paiement Moosyl non configuré sur le serveur."});

    const base=(process.env.PUBLIC_APP_URL||"").replace(/\/$/,"");
    if(!base)return res.status(500).json({error:"PUBLIC_APP_URL manquante."});

    const paymentRequest=await moosyl("/payment-request",{
      amount:String(serverTotal),
      transactionId:order.id,
      phoneNumber:phoneNumber||null
    });
    const paymentRequestId=paymentRequest?.data?.id||paymentRequest?.id;
    const checkout=await moosyl("/checkout-session",{
      paymentRequestId,
      transactionId:order.id,
      amount:String(serverTotal),
      successUrl:`${base}/?payment=success&order=${order.id}`,
      cancelUrl:`${base}/?payment=cancelled&order=${order.id}`,
      expiresInMinutes:30
    });
    const checkoutUrl=checkout?.checkoutUrl||checkout?.data?.checkoutUrl;
    if(!checkoutUrl)throw new Error("Moosyl n'a pas retourné d'URL de paiement.");
    await admin.from("orders").update({payment_reference:paymentRequestId,payment_checkout_url:checkoutUrl}).eq("id",order.id);
    res.json({order,payment:{mode:"moosyl",checkoutUrl,message:"Redirection vers le paiement sécurisé Moosyl."}});
  }catch(e){res.status(500).json({error:e.message||"Impossible de créer le paiement"});}
});

app.get("/api/orders",auth,async(req,res)=>{const {data,error}=await admin.from("orders").select("id,total,payment_method,status,created_at,payment_reference,order_items(product_id,quantity,unit_price)").eq("customer_id",req.user.id).order("created_at",{ascending:false});if(error)return res.status(500).json({error:error.message});res.json(data||[])});

function validWebhook(req){
  const sig=req.headers["x-webhook-signature"];
  if(!sig||!process.env.MOOSYL_WEBHOOK_SECRET)return false;
  const expected="sha256="+crypto.createHmac("sha256",process.env.MOOSYL_WEBHOOK_SECRET).update(req.body).digest("hex");
  try{return crypto.timingSafeEqual(Buffer.from(sig),Buffer.from(expected))}catch{return false}
}
app.post("/api/payments/webhook",async(req,res)=>{
  if(!validWebhook(req))return res.status(401).json({error:"Invalid webhook signature"});
  try{
    const payload=JSON.parse(req.body.toString("utf8"));
    const data=payload.data||{};
    const ref=data.transactionId||data.referenceId||data.id;
    const event=String(payload.event||req.headers["x-webhook-event"]||"").toLowerCase();
    if(!ref)return res.status(400).json({error:"No payment reference"});
    let status=null;
    if(event.includes("created"))status="pending";
    if(event.includes("updated")||event.includes("payment")) {
      const s=String(data.status||"").toLowerCase();
      if(["paid","success","completed","complete","succeeded"].includes(s))status="paid";
      if(["failed","cancelled","canceled","rejected","expired"].includes(s))status="failed";
    }
    if(status)await admin.from("orders").update({status}).eq("id",ref);
    res.json({received:true});
  }catch(e){res.status(400).json({error:"Invalid payload"});}
});

app.get("*",(req,res)=>res.sendFile(path.join(__dirname,"public","index.html")));
app.listen(process.env.PORT||3000,()=>console.log("ShopMaur Moosyl production server running"));
