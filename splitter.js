(function (root) {
  const ns = (root.DraftPad = root.DraftPad || {});

  function splitLongPiece(text, limit) {
    if (text.length <= limit) return [text];

    const sentences = text.match(/[^.!?]+[.!?]*\s*/g) || [text];
    const chunks = [];
    let current = "";

    for (const rawSentence of sentences) {
      const sentence = rawSentence.trim();
      if (!sentence) continue;

      if (sentence.length > limit) {
        if (current) {
          chunks.push(current);
          current = "";
        }
        const words = sentence.split(/\s+/);
        for (const word of words) {
          if (!current) {
            current = word;
          } else if (current.length + 1 + word.length <= limit) {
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
      } else if (current.length + 1 + sentence.length <= limit) {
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
      } else if (current.length + 2 + piece.length <= limit) {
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

  function splitIntoPosts(text, options) {
    const limit = Math.max(40, (options && options.limit) || 280);
    const numbered = Boolean(options && options.numbered);
    if (typeof text !== "string" || !text.trim()) return [];

    const paragraphs = text
      .trim()
      .split(/\n\s*\n+/)
      .map((p) => p.trim())
      .filter(Boolean);

    if (!numbered) {
      return chunkParagraphs(paragraphs, limit);
    }

    // Reserve space for the longest " N/N" suffix after estimating post count.
    let suffixReserve = 4;
    let posts = chunkParagraphs(paragraphs, Math.max(20, limit - suffixReserve));
    if (posts.length > 1) {
      const actualReserve = (" " + posts.length + "/" + posts.length).length;
      if (actualReserve !== suffixReserve) {
        posts = chunkParagraphs(paragraphs, Math.max(20, limit - actualReserve));
      }
      const total = posts.length;
      return posts.map((post, i) => post + " " + (i + 1) + "/" + total);
    }
    return posts;
  }

  ns.splitter = {
    splitLongPiece,
    splitIntoPosts,
  };
})(globalThis);
