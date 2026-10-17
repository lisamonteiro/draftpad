(function (root) {
  const ns = (root.DraftPad = root.DraftPad || {});
  const URL_PATTERN = /https?:\/\/\S+/g;
  const SHORTENED_URL_LENGTH = 23;

  function measurePostLength(text) {
    if (typeof text !== "string") return 0;
    return text.replace(URL_PATTERN, (url) =>
      url.length > SHORTENED_URL_LENGTH ? "x".repeat(SHORTENED_URL_LENGTH) : url
    ).length;
  }

  function splitLongPiece(text, limit) {
    if (measurePostLength(text) <= limit) return [text];

    const sentences = text.match(/[^.!?]+[.!?]*\s*/g) || [text];
    const chunks = [];
    let current = "";

    for (const rawSentence of sentences) {
      const sentence = rawSentence.trim();
      if (!sentence) continue;

      if (measurePostLength(sentence) > limit) {
        if (current) {
          chunks.push(current);
          current = "";
        }
        const words = sentence.split(/\s+/);
        for (const word of words) {
          if (!current) {
            current = word;
          } else if (measurePostLength(current + " " + word) <= limit) {
            current = current + " " + word;
          } else {
            chunks.push(current);
            current = word;
          }
        }
        continue;
      }

      if (!current) {
        current = sentence;
      } else if (measurePostLength(current + " " + sentence) <= limit) {
        current = current + " " + sentence;
      } else {
        chunks.push(current);
        current = sentence;
      }
    }

    if (current) {
      chunks.push(current);
    }
    return chunks;
  }

  function chunkParagraphs(paragraphs, limit) {
    const pieces = [];
    for (const para of paragraphs) {
      for (const chunk of splitLongPiece(para, limit)) {
        pieces.push(chunk);
      }
    }

    const posts = [];
    let current = "";
    for (const piece of pieces) {
      if (!current) {
        current = piece;
      } else if (measurePostLength(current + "\n\n" + piece) <= limit) {
        current = current + "\n\n" + piece;
      } else {
        posts.push(current);
        current = piece;
      }
    }
    if (current) {
      posts.push(current);
    }
    return posts;
  }

  function splitSections(text) {
    return text
      .split(/^\s*---\s*$/m)
      .map((section) => section.trim())
      .filter(Boolean);
  }

  function chunkSections(sections, limit) {
    const allPosts = [];
    for (const section of sections) {
      const paragraphs = section
        .split(/\n\s*\n+/)
        .map((p) => p.trim())
        .filter(Boolean);
      for (const post of chunkParagraphs(paragraphs, limit)) {
        allPosts.push(post);
      }
    }
    return allPosts;
  }

  function splitIntoPosts(text, options) {
    const limit = Math.max(40, (options && options.limit) || 280);
    const numbered = Boolean(options && options.numbered);
    if (typeof text !== "string" || !text.trim()) return [];

    const sections = splitSections(text);
    if (sections.length === 0) return [];

    if (!numbered) {
      return chunkSections(sections, limit);
    }

    // Reserve space for the longest " N/N" suffix after estimating post count.
    let suffixReserve = 4;
    let posts = chunkSections(sections, Math.max(20, limit - suffixReserve));
    if (posts.length > 1) {
      const actualReserve = (" " + posts.length + "/" + posts.length).length;
      if (actualReserve !== suffixReserve) {
        posts = chunkSections(sections, Math.max(20, limit - actualReserve));
      }
      const total = posts.length;
      return posts.map((post, i) => post + " " + (i + 1) + "/" + total);
    }
    return posts;
  }

  ns.splitter = {
    SHORTENED_URL_LENGTH,
    measurePostLength,
    splitLongPiece,
    splitIntoPosts,
  };
})(globalThis);
