const FILE_PATH = 'store-state.json';

async function fetchGitHubFile() {
  const owner = process.env.GITHUB_OWNER;
  const repo = process.env.GITHUB_REPO;
  const branch = process.env.GITHUB_BRANCH || 'main';
  const token = process.env.GITHUB_TOKEN;

  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${FILE_PATH}?ref=${encodeURIComponent(branch)}&_=${Date.now()}`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'Cache-Control': 'no-store'
    },
    cache: 'no-store'
  });

  if (res.status === 404) {
    return { sha: null, state: { banners: null, products: [] } };
  }

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`GitHub read failed (${res.status}): ${errText}`);
  }

  const fileData = await res.json();
  const decoded = Buffer.from(fileData.content || '', 'base64').toString('utf8');
  const parsed = decoded ? JSON.parse(decoded) : {};

  return {
    sha: fileData.sha,
    state: {
      banners: parsed.banners || null,
      products: Array.isArray(parsed.products) ? parsed.products : []
    }
  };
}

async function saveGitHubFile(state, sha) {
  const owner = process.env.GITHUB_OWNER;
  const repo = process.env.GITHUB_REPO;
  const branch = process.env.GITHUB_BRANCH || 'main';
  const token = process.env.GITHUB_TOKEN;

  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${FILE_PATH}`;
  const body = {
    message: 'Update store-state.json from WARDA Clothing admin',
    content: Buffer.from(JSON.stringify(state, null, 2), 'utf8').toString('base64'),
    branch
  };

  if (sha) {
    body.sha = sha;
  }

  const res = await fetch(url, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`GitHub write failed (${res.status}): ${errText}`);
  }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');

  if (req.method === 'GET') {
    try {
      const { state } = await fetchGitHubFile();
      return res.status(200).json(state);
    } catch (error) {
      return res.status(500).json({ error: error.message });
    }
  }

  if (req.method === 'POST') {
    const { token, action, banners, product, productId } = req.body || {};
    const expectedToken = process.env.ADMIN_TOKEN;

    if (!expectedToken || token !== expectedToken) {
      return res.status(401).json({ error: 'Invalid admin token' });
    }

    try {
      const { sha, state } = await fetchGitHubFile();

      if (action === 'update_banners' && banners) {
        state.banners = banners;
        await saveGitHubFile(state, sha);
        return res.status(200).json({ success: true, banners: state.banners });
      }

      if (action === 'add_product' && product) {
        state.products.unshift({
          ...product,
          images: (product.images || []).slice(0, 5)
        });
        await saveGitHubFile(state, sha);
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
        await saveGitHubFile(state, sha);
        return res.status(200).json({ success: true, products: state.products });
      }

      if (action === 'delete_product' && productId) {
        state.products = state.products.filter(p => p.id !== productId);
        await saveGitHubFile(state, sha);
        return res.status(200).json({ success: true, products: state.products });
      }

      return res.status(400).json({ error: 'Unsupported action' });
    } catch (error) {
      return res.status(500).json({ error: error.message });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
