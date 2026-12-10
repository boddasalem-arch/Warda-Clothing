import { put, list } from '@vercel/blob';

const STORE_BLOB_PATH = 'warda-clothing/store-state.json';

async function readStoreState() {
  const { blobs } = await list({ prefix: STORE_BLOB_PATH, limit: 10 });
  if (!blobs || blobs.length === 0) {
    return { banners: null, products: [] };
  }

  blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
  const res = await fetch(`${blobs[0].url}?t=${Date.now()}`, { cache: 'no-store' });
  if (!res.ok) {
    return { banners: null, products: [] };
  }

  const data = await res.json();
  return {
    banners: data.banners || null,
    products: Array.isArray(data.products) ? data.products : []
  };
}

async function writeStoreState(state) {
  await put(STORE_BLOB_PATH, JSON.stringify(state), {
    access: 'public',
    addRandomSuffix: true,
    contentType: 'application/json'
  });
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  if (req.method === 'GET') {
    try {
      const state = await readStoreState();
      return res.status(200).json(state);
    } catch (error) {
      return res.status(500).json({
        error: error.message || 'Failed to read store state. Check Blob storage & BLOB_READ_WRITE_TOKEN.'
      });
    }
  }

  if (req.method === 'POST') {
    const { token, action, banners, product, productId } = req.body || {};
    const expectedToken = process.env.ADMIN_TOKEN;

    if (!expectedToken || token !== expectedToken) {
      return res.status(401).json({ error: 'Invalid admin token' });
    }

    try {
      const state = await readStoreState();

      if (action === 'update_banners' && banners) {
        state.banners = banners;
        await writeStoreState(state);
        return res.status(200).json({ success: true, banners: state.banners });
      }

      if (action === 'add_product' && product) {
        state.products.unshift({
          ...product,
          images: (product.images || []).slice(0, 5)
        });
        await writeStoreState(state);
        return res.status(200).json({ success: true, products: state.products });
      }

      if (action === 'update_product' && product && product.id) {
        const idx = state.products.findIndex(p => p.id === product.id);
        if (idx === -1) {
          state.products.unshift({
            ...product,
            images: (product.images || []).slice(0, 5)
          });
        } else {
          state.products[idx] = {
            ...state.products[idx],
            ...product,
            images: (product.images || []).slice(0, 5)
          };
        }
        await writeStoreState(state);
        return res.status(200).json({ success: true, products: state.products });
      }

      if (action === 'delete_product' && productId) {
        state.products = state.products.filter(p => p.id !== productId);
        await writeStoreState(state);
        return res.status(200).json({ success: true, products: state.products });
      }

      return res.status(400).json({ error: 'Unsupported action' });
    } catch (error) {
      return res.status(500).json({
        error: error.message || 'Storage write failed. Make sure Vercel Blob is connected.'
      });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
