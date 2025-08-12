(function (root) {
  const ns = (root.DraftPad = root.DraftPad || {});

  function splitIntoPosts(text, options) {
    const limit = (options && options.limit) || 280;
    if (typeof text !== "string" || !text.trim()) return [];

    const paragraphs = text
      .trim()
      .split(/\n\s*\n+/)
      .map((p) => p.trim())
      .filter(Boolean);

    const posts = [];
    let current = "";

    for (const para of paragraphs) {
      if (!current) {
        current = para;
      } else if (current.length + 2 + para.length <= limit) {
        current = current + "\n\n" + para;
      } else {
        posts.push(current);
        current = para;
      }
    }

    if (current) {
      posts.push(current);
    }

    return posts;
  }

  ns.splitter = {
    splitIntoPosts,
  };
})(globalThis);
