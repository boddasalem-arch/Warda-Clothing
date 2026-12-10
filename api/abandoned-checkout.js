const MEMORY_STORE = {
  banners: null,
  products: []
};

export default async function handler(req, res) {
  if (req.method === 'GET') {
    return res.status(200).json({
      banners: MEMORY_STORE.banners,
      products: MEMORY_STORE.products
    });
  }

  if (req.method === 'POST') {
    const { token, action, banners, product } = req.body || {};
    const expectedToken = process.env.ADMIN_TOKEN;

    if (!expectedToken || token !== expectedToken) {
      return res.status(401).json({ error: 'Invalid admin token' });
    }

    if (action === 'update_banners' && banners) {
      MEMORY_STORE.banners = banners;
      return res.status(200).json({ success: true, banners: MEMORY_STORE.banners });
    }

    if (action === 'add_product' && product) {
      MEMORY_STORE.products.unshift({
        ...product,
        images: (product.images || []).slice(0, 5)
      });
      return res.status(200).json({ success: true, product });
    }

    return res.status(400).json({ error: 'Unsupported action' });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
