   export default async function handler(req, res) {
     res.setHeader('Access-Control-Allow-Origin', '*');
     res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
     res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

     if (req.method === 'OPTIONS') return res.status(200).end();
     if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

     const { plan, email, name } = req.body;
     const grossAmount = plan === 'lifetime' ? 49000 : 25000;
     const orderId = 'RC-' + Date.now();

     const authString = Buffer.from(process.env.MIDTRANS_SERVER_KEY + ':').toString('base64');

     try {
       const response = await fetch('https://app.midtrans.com/snap/v1/transactions', {
         method: 'POST',
         headers: {
           'Accept': 'application/json',
           'Content-Type': 'application/json',
           'Authorization': `Basic ${authString}`
         },
         body: JSON.stringify({
           transaction_details: { order_id: orderId, gross_amount: grossAmount },
           customer_details: { first_name: name || 'Pengguna', email: email || 'user@rasadancerita.app' },
           item_details: [{
             id: plan,
             price: grossAmount,
             quantity: 1,
             name: plan === 'lifetime' ? 'Rasa & Cerita Premium (Seumur Hidup)' : 'Rasa & Cerita Premium (Tahunan)'
           }]
         })
       });

       const data = await response.json();
       return res.status(200).json({ orderId, token: data.token, redirect_url: data.redirect_url });
     } catch (err) {
       return res.status(500).json({ error: 'Gagal membuat transaksi Midtrans' });
     }
   }
   
