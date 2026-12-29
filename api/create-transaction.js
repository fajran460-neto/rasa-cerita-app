export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const serverKey = (process.env.MIDTRANS_SERVER_KEY || '').trim();
  if (!serverKey) {
    return res.status(500).json({ error: 'MIDTRANS_SERVER_KEY kosong di Vercel! Pastikan sudah Save & Redeploy.' });
  }

  const { plan, email, name } = req.body;
  const grossAmount = plan === 'lifetime' ? 49000 : 25000;
  const orderId = 'RC-' + Date.now();

  const authString = Buffer.from(serverKey + ':').toString('base64');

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
    if (!data.token) {
      return res.status(400).json({
        error: `Midtrans menolak (Key awalan: ${serverKey.slice(0, 12)}..., panjang: ${serverKey.length}): ${JSON.stringify(data)}`
      });
    }
    return res.status(200).json({ orderId, token: data.token, redirect_url: data.redirect_url });
  } catch (err) {
    return res.status(500).json({ error: 'Gagal membuat transaksi Midtrans' });
  }
}
