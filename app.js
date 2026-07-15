const DailyEnglishCoach = (() => {
  const sampleText =
    "Hello, I want to make the website of my daily English report. I want to take three steps. First step, you correct my writing, daily writing. And then second step, you suggest more interpretive, more high-level English. Third step, I want to rewrite. And then you correct again how many percent is exactly the same as yours. And then you suggest them to rewrite too.";

  const correctionRules = [
    {
      pattern: /\bmake the website of\b/gi,
      replacement: "build a website for",
      note: 'Use "build a website for" when describing a website project.',
    },
    {
      pattern: /\bI want to take three steps\b/gi,
      replacement: "I want to use a three-step process",
      note: 'Use "three-step process" for a clearer workflow.',
    },
    {
      pattern: /\bFirst step, you correct my writing, daily writing\b/gi,
      replacement: "In the first step, you correct my daily writing",
      note: "Make step descriptions complete and natural.",
    },
    {
      pattern: /\bAnd then second step\b/gi,
      replacement: "In the second step",
      note: "Use step transitions instead of repeating \"and then.\"",
    },
    {
      pattern: /\bmore interpretive, more high-level English\b/gi,
      replacement: "more interpretive, higher-level English",
      note: 'Use "higher-level" instead of repeating "more."',
    },
    {
      pattern: /\bThird step\b/gi,
      replacement: "In the third step",
      note: "Use parallel wording for each step.",
    },
    {
      pattern: /\bcorrect again how many percent is exactly the same as yours\b/gi,
      replacement:
        "correct it again and tell me what percentage is exactly the same as yours",
      note: 'Use "what percentage" for comparison questions.',
    },
    {
      pattern: /\bsuggest them to rewrite too\b/gi,
      replacement: "suggest how I can rewrite it again",
      note: "Clarify who is rewriting and what action should happen next.",
    },
    {
      pattern: /\bdont\b/gi,
      replacement: "don't",
      note: "Add the apostrophe in common contractions.",
    },
    {
      pattern: /\bcant\b/gi,
      replacement: "can't",
      note: "Add the apostrophe in common contractions.",
    },
    {
      pattern: /\bim\b/gi,
      replacement: "I'm",
      note: "Capitalize and punctuate the contraction \"I'm.\"",
    },
    {
      pattern: /\bi\b/g,
      replacement: "I",
      note: "Capitalize the pronoun \"I.\"",
    },
  ];

  const elevatedPhrases = [
    [/\bI want to\b/gi, "I would like to"],
    [/\buse\b/gi, "apply"],
    [/\bcorrect\b/gi, "refine"],
    [/\bwriting\b/gi, "written expression"],
    [/\bsuggest\b/gi, "recommend"],
    [/\brewrite\b/gi, "revise"],
    [/\bagain\b/gi, "once more"],
    [/\bshow\b/gi, "demonstrate"],
    [/\blearned\b/gi, "gained insight into"],
    [/\bimprove\b/gi, "strengthen"],
    [/\bgood\b/gi, "effective"],
    [/\bbad\b/gi, "challenging"],
    [/\bvery\b/gi, "particularly"],
    [/\bso\b/gi, "therefore"],
    [/\bbecause\b/gi, "since"],
  ];

  function normalizeWhitespace(text) {
    return text.replace(/\s+/g, " ").trim();
  }

  function capitalizeSentences(text) {
    return text.replace(/(^\s*[a-z])|([.!?]\s+[a-z])/g, (match) =>
      match.toUpperCase(),
    );
  }

  function ensureFinalPunctuation(text) {
    if (!text) {
      return text;
    }

    return /[.!?]$/.test(text) ? text : `${text}.`;
  }

  function applySpacing(text) {
    return text
      .replace(/\s+([,.!?;:])/g, "$1")
      .replace(/([,.!?;:])([^\s"')\]])/g, "$1 $2")
      .replace(/\s{2,}/g, " ");
  }

  function correctWriting(input) {
    const notes = [];
    const changes = [];
    let corrected = normalizeWhitespace(input || "");

    if (!corrected) {
      return {
        text: "",
        notes: ["Write a report first, then run the correction step."],
        changes: [],
      };
    }

    const spacingFixed = applySpacing(corrected);
    if (spacingFixed !== corrected) {
      notes.push("Cleaned up spacing around punctuation.");
      corrected = spacingFixed;
    }

    correctionRules.forEach((rule) => {
      rule.pattern.lastIndex = 0;
      const match = rule.pattern.exec(corrected);
      if (!match) {
        return;
      }

      const before = match[0];
      const after = before.replace(rule.pattern, rule.replacement);
      notes.push(rule.note);
      changes.push({ before, after, note: rule.note });
      corrected = corrected.replace(rule.pattern, rule.replacement);
    });

    const capitalized = capitalizeSentences(corrected);
    if (capitalized !== corrected) {
      notes.push("Capitalized sentence openings.");
      corrected = capitalized;
    }

    const punctuated = ensureFinalPunctuation(corrected);
    if (punctuated !== corrected) {
      const note = "Added final punctuation.";
      notes.push(note);
      changes.push({
        before: "",
        after: punctuated.slice(corrected.length),
        note,
      });
      corrected = punctuated;
    }

    return {
      text: punctuated,
      notes: notes.length
        ? [...new Set(notes)]
        : ["No common issues found. Read once more for meaning and detail."],
      changes,
    };
  }

  function splitSentences(text) {
    return (normalizeWhitespace(text).match(/[^.!?]+[.!?]*/g) || [])
      .map((sentence) => sentence.trim())
      .filter(Boolean);
  }

  function makeHigherLevel(input) {
    const corrected = correctWriting(input).text;
    if (!corrected) {
      return "";
    }

    let elevated = corrected;
    elevatedPhrases.forEach(([pattern, replacement]) => {
      elevated = elevated.replace(pattern, replacement);
    });

    const sentences = splitSentences(elevated);
    if (sentences.length > 1) {
      elevated = sentences
        .map((sentence, index) => {
          if (index === 0) {
            return sentence;
          }

          if (/^(in|then|finally|overall|therefore)\b/i.test(sentence)) {
            return sentence;
          }

          return `Additionally, ${sentence.charAt(0).toLowerCase()}${sentence.slice(1)}`;
        })
        .join(" ");
    }

    if (!/\b(overall|in summary|this experience|this process)\b/i.test(elevated)) {
      elevated +=
        " Overall, this process helps me move beyond basic accuracy and develop clearer, more reflective English.";
    }

    return elevated;
  }

  function tokenize(text) {
    return (text.toLowerCase().match(/[a-z0-9']+/g) || []).filter(Boolean);
  }

  function longestCommonSubsequenceLength(leftTokens, rightTokens) {
    const previous = new Array(rightTokens.length + 1).fill(0);
    const current = new Array(rightTokens.length + 1).fill(0);

    for (let i = 1; i <= leftTokens.length; i += 1) {
      for (let j = 1; j <= rightTokens.length; j += 1) {
        current[j] =
          leftTokens[i - 1] === rightTokens[j - 1]
            ? previous[j - 1] + 1
            : Math.max(previous[j], current[j - 1]);
      }

      previous.splice(0, previous.length, ...current);
      current.fill(0);
    }

    return previous[rightTokens.length];
  }

  function calculateSimilarity(rewrite, model) {
    const rewriteTokens = tokenize(rewrite);
    const modelTokens = tokenize(model);

    if (!rewriteTokens.length || !modelTokens.length) {
      return {
        percent: 0,
        matchedWords: 0,
        modelWords: modelTokens.length,
      };
    }

    const matchedWords = longestCommonSubsequenceLength(rewriteTokens, modelTokens);

    return {
      percent: Math.round((matchedWords / modelTokens.length) * 100),
      matchedWords,
      modelWords: modelTokens.length,
    };
  }

  function findMissingKeywords(rewrite, model) {
    const rewriteWords = new Set(tokenize(rewrite));
    const modelWords = tokenize(model);
    const ignored = new Set([
      "the",
      "and",
      "that",
      "this",
      "with",
      "from",
      "into",
      "your",
      "mine",
      "would",
      "could",
      "should",
      "once",
      "more",
    ]);

    return [...new Set(modelWords)]
      .filter((word) => word.length > 5 && !ignored.has(word) && !rewriteWords.has(word))
      .slice(0, 6);
  }

  function buildRewriteAdvice(rewrite, model, correctedRewrite) {
    if (!normalizeWhitespace(rewrite)) {
      return "Write your own version first. Try to keep the model's structure while using your own memory and details.";
    }

    const similarity = calculateSimilarity(rewrite, model);
    const missingKeywords = findMissingKeywords(rewrite, model);
    const advice = [];

    if (similarity.percent >= 90) {
      advice.push(
        "Excellent match. For the next rewrite, keep the same accuracy but add one specific personal detail.",
      );
    } else if (similarity.percent >= 70) {
      advice.push(
        "Strong rewrite. Review the model again and copy its transition words more carefully.",
      );
    } else if (similarity.percent >= 45) {
      advice.push(
        "Good start. Keep the same order as the suggested version: purpose, process, comparison, then next action.",
      );
    } else {
      advice.push(
        "Rewrite once more while looking at the suggested version sentence by sentence.",
      );
    }

    if (missingKeywords.length) {
      advice.push(`Try using these model words: ${missingKeywords.join(", ")}.`);
    }

    if (correctedRewrite && correctedRewrite !== normalizeWhitespace(rewrite)) {
      advice.push("Also compare your rewrite with the corrected rewrite above for grammar and punctuation.");
    }

    return advice.join(" ");
  }

  function setNotes(notesElement, notes) {
    notesElement.innerHTML = "";
    notes.forEach((note) => {
      const item = document.createElement("li");
      item.textContent = note;
      notesElement.appendChild(item);
    });
  }

  async function postJSON(url, payload) {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.error || `Request failed (${response.status})`);
    }

    return data;
  }

  async function fetchAIStatus() {
    const response = await fetch("/api/health");
    if (!response.ok) {
      return { aiEnabled: false, model: null };
    }

    return response.json();
  }

  async function correctWritingWithAI(input) {
    return postJSON("/api/correct", { text: input });
  }

  async function makeHigherLevelWithAI(input) {
    return postJSON("/api/elevate", { text: input });
  }

  async function lookupVocabularyWithAI(word, context) {
    return postJSON("/api/vocabulary", { word, context });
  }

  async function checkPronunciationWithAI(target, heard) {
    return postJSON("/api/pronunciation-check", { target, heard });
  }

  async function transcribeRecordingWithAI(audioBase64, mimeType) {
    return postJSON("/api/transcribe", { audio: audioBase64, mimeType });
  }

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = String(reader.result || "");
        const base64 = result.includes(",") ? result.split(",")[1] : result;
        resolve(base64);
      };
      reader.onerror = () => reject(new Error("Could not read the audio recording."));
      reader.readAsDataURL(blob);
    });
  }

  function getSupportedRecordingMimeType() {
    if (typeof MediaRecorder === "undefined") {
      return "";
    }

    const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"];
    return candidates.find((type) => MediaRecorder.isTypeSupported(type)) || "";
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function escapeAttr(value) {
    return escapeHtml(String(value || "").replace(/\s+/g, " ").trim());
  }

  function tokenizeForDiff(text) {
    return String(text || "").match(/\S+|\s+/g) || [];
  }

  function buildDiffOps(originalTokens, correctedTokens) {
    const rows = originalTokens.length + 1;
    const cols = correctedTokens.length + 1;
    const table = Array.from({ length: rows }, () => new Array(cols).fill(0));

    for (let i = 1; i < rows; i += 1) {
      for (let j = 1; j < cols; j += 1) {
        table[i][j] =
          originalTokens[i - 1] === correctedTokens[j - 1]
            ? table[i - 1][j - 1] + 1
            : Math.max(table[i - 1][j], table[i][j - 1]);
      }
    }

    const ops = [];
    let i = originalTokens.length;
    let j = correctedTokens.length;

    while (i > 0 || j > 0) {
      if (
        i > 0 &&
        j > 0 &&
        originalTokens[i - 1] === correctedTokens[j - 1]
      ) {
        ops.push({ type: "equal", token: originalTokens[i - 1] });
        i -= 1;
        j -= 1;
      } else if (j > 0 && (i === 0 || table[i][j - 1] >= table[i - 1][j])) {
        ops.push({ type: "insert", token: correctedTokens[j - 1] });
        j -= 1;
      } else {
        ops.push({ type: "delete", token: originalTokens[i - 1] });
        i -= 1;
      }
    }

    ops.reverse();
    return ops;
  }

  function resolveChangeNote(removed, added, changes) {
    const addedNorm = normalizeWhitespace(added).toLowerCase();
    const removedNorm = normalizeWhitespace(removed).toLowerCase();
    let bestNote = "";
    let bestScore = Number.POSITIVE_INFINITY;

    for (const change of changes || []) {
      const note = String(change.note || "").trim();
      if (!note) {
        continue;
      }

      const after = normalizeWhitespace(change.after || "").toLowerCase();
      const before = normalizeWhitespace(change.before || "").toLowerCase();
      let matched = false;
      let score = Number.POSITIVE_INFINITY;

      if (after) {
        if (after === addedNorm) {
          matched = true;
          score = 0;
        } else if (addedNorm.includes(after) || after.includes(addedNorm)) {
          matched = true;
          score = Math.abs(after.length - addedNorm.length) + 1;
        }
      }

      if (!matched && before && removedNorm) {
        if (before === removedNorm) {
          matched = true;
          score = 0;
        } else if (removedNorm.includes(before) || before.includes(removedNorm)) {
          matched = true;
          score = Math.abs(before.length - removedNorm.length) + 1;
        }
      }

      if (matched && score < bestScore) {
        bestScore = score;
        bestNote = note;
      }
    }

    if (bestNote) {
      return bestNote;
    }

    const removedText = normalizeWhitespace(removed);
    const addedText = normalizeWhitespace(added);

    if (removedText && addedText) {
      return `Changed “${removedText}” to “${addedText}”.`;
    }

    if (addedText) {
      return `Added “${addedText}”.`;
    }

    return "Suggested correction.";
  }

  function markCorrections(original, corrected, changes = []) {
    const text = corrected || "";
    if (!text) {
      return "";
    }

    if (!original || normalizeWhitespace(original) === normalizeWhitespace(text)) {
      return escapeHtml(text);
    }

    const ops = buildDiffOps(tokenizeForDiff(original), tokenizeForDiff(text));
    let html = "";
    let index = 0;

    while (index < ops.length) {
      const op = ops[index];

      if (op.type === "equal") {
        html += escapeHtml(op.token);
        index += 1;
        continue;
      }

      let removed = "";
      let added = "";
      const addedTokens = [];

      while (index < ops.length && ops[index].type !== "equal") {
        if (ops[index].type === "delete") {
          removed += ops[index].token;
        } else {
          added += ops[index].token;
          addedTokens.push(ops[index].token);
        }
        index += 1;
      }

      if (!addedTokens.length) {
        continue;
      }

      let start = 0;
      let end = addedTokens.length;

      while (start < end && !/\S/.test(addedTokens[start])) {
        html += escapeHtml(addedTokens[start]);
        start += 1;
      }

      while (end > start && !/\S/.test(addedTokens[end - 1])) {
        end -= 1;
      }

      const coreTokens = addedTokens.slice(start, end);
      const trailingTokens = addedTokens.slice(end);

      if (!coreTokens.length) {
        for (const token of trailingTokens) {
          html += escapeHtml(token);
        }
        continue;
      }

      const content = coreTokens.map((token) => escapeHtml(token)).join("");
      const coreAdded = coreTokens.join("");
      const note = resolveChangeNote(removed, coreAdded, changes);
      const tip = escapeAttr(note);
      html += `<mark class="correction-fix" tabindex="0" data-tip="${tip}" aria-label="${tip}">${content}</mark>`;

      for (const token of trailingTokens) {
        html += escapeHtml(token);
      }
    }

    return html;
  }

  function renderCorrectedDisplay(
    original,
    corrected,
    displayElement,
    hiddenTextarea,
    changes = [],
  ) {
    const text = corrected || "";
    hiddenTextarea.value = text;

    if (!text) {
      displayElement.innerHTML =
        '<p class="elevated-placeholder">Corrected writing will appear here with fixes underlined.</p>';
      return;
    }

    displayElement.innerHTML = markCorrections(original, text, changes);
  }

  function normalizeWord(value) {
    return String(value || "")
      .toLowerCase()
      .replace(/[^a-z']/g, "");
  }

  function renderElevatedDisplay(text, displayElement, hiddenTextarea) {
    hiddenTextarea.value = text || "";

    if (!text) {
      displayElement.innerHTML =
        '<p class="elevated-placeholder">Generate a higher-level version, then tap any word to study it.</p>';
      return;
    }

    const tokens = text.match(/\w+|[^\w\s]|\s+/g) || [];
    const html = tokens
      .map((token) => {
        const key = normalizeWord(token);
        if (key) {
          return `<button type="button" class="vocab-word" data-word="${escapeHtml(key)}">${escapeHtml(token)}</button>`;
        }
        return escapeHtml(token);
      })
      .join("");

    displayElement.innerHTML = html;
  }

  function extractFallbackVocabulary(text) {
    const common = new Set([
      "about",
      "after",
      "again",
      "also",
      "because",
      "before",
      "could",
      "daily",
      "english",
      "first",
      "from",
      "have",
      "help",
      "into",
      "like",
      "make",
      "more",
      "need",
      "once",
      "process",
      "report",
      "second",
      "should",
      "step",
      "that",
      "their",
      "them",
      "then",
      "there",
      "these",
      "they",
      "third",
      "this",
      "through",
      "today",
      "want",
      "what",
      "when",
      "which",
      "while",
      "with",
      "would",
      "write",
      "your",
    ]);

    return [...new Set(tokenize(text))]
      .filter((word) => word.length > 6 && !common.has(word))
      .slice(0, 6)
      .map((word) => ({
        word,
        definition: "Tap with AI enabled to see an English definition.",
        synonyms: [],
        examples: [],
      }));
  }

  function normalizeVocabularyItem(item, fallbackWord = "") {
    const examples = Array.isArray(item.examples)
      ? item.examples.filter(Boolean)
      : item.example
        ? [item.example]
        : [];

    const synonyms = Array.isArray(item.synonyms)
      ? item.synonyms.filter(Boolean)
      : [];

    return {
      word: item.word || fallbackWord,
      definition: item.definition || "",
      pronunciation: item.pronunciation || "",
      synonyms: synonyms.slice(0, 3),
      examples: examples.slice(0, 3),
    };
  }

  function showVocabularyCard(cardElements, item) {
    const normalized = normalizeVocabularyItem(item);

    cardElements.word.textContent = normalized.word || "";
    cardElements.panel.dataset.word = normalized.word || "";

    if (normalized.pronunciation) {
      cardElements.pronunciation.textContent = `Suggested pronunciation: ${normalized.pronunciation}`;
    } else {
      cardElements.pronunciation.textContent = "Suggested pronunciation: tap the button below to hear the word.";
    }

    cardElements.definition.textContent = normalized.definition || "";

    if (normalized.synonyms.length) {
      cardElements.synonyms.textContent = `Synonyms: ${normalized.synonyms.join(", ")}`;
    } else {
      cardElements.synonyms.textContent = "";
    }

    cardElements.examples.innerHTML = "";
    normalized.examples.forEach((example) => {
      const entry = document.createElement("li");
      entry.textContent = example;
      cardElements.examples.appendChild(entry);
    });

    cardElements.panel.hidden = false;
  }

  function hideVocabularyCard(cardElements) {
    cardElements.panel.hidden = true;
  }

  function setPronunciationFeedback(feedbackElement, items) {
    feedbackElement.innerHTML = "";
    items.forEach((item) => {
      const entry = document.createElement("li");
      entry.textContent = item;
      feedbackElement.appendChild(entry);
    });
  }

  function buildLocalPronunciationFeedback(target, heard) {
    const targetWords = tokenize(target);
    const heardWords = new Set(tokenize(heard));
    const missed = targetWords.filter((word) => !heardWords.has(word));

    if (!heardWords.size) {
      return {
        score: 0,
        summary: "No speech was detected. Try again in a quiet place, close to the microphone.",
        feedback: ["Speak clearly and read the suggested text from the beginning."],
      };
    }

    const score = Math.max(
      0,
      Math.round(((targetWords.length - missed.length) / Math.max(targetWords.length, 1)) * 100),
    );

    const feedback = missed.slice(0, 8).map((word) => {
      return `${word}: this word was missing or unclear. Slow down and say each syllable clearly.`;
    });

    return {
      score,
      summary:
        score >= 85
          ? "Nice reading. A few words can still be sharper."
          : "Good effort. Focus on the words listed below and read the sentence again.",
      feedback: feedback.length
        ? feedback
        : ["Your reading matched most of the text. Read once more for smoother rhythm."],
    };
  }

  function speakWithBrowser(text) {
    if (!("speechSynthesis" in window)) {
      throw new Error("Text-to-speech is not supported in this browser.");
    }

    return new Promise((resolve, reject) => {
      const voices = window.speechSynthesis.getVoices();
      const englishVoice =
        voices.find((voice) => voice.lang === "en-US" && voice.localService) ||
        voices.find((voice) => voice.lang.startsWith("en")) ||
        voices[0] ||
        null;

      window.speechSynthesis.cancel();
      window.speechSynthesis.resume();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-US";
      utterance.rate = 0.86;
      if (englishVoice) {
        utterance.voice = englishVoice;
      }

      utterance.onend = () => resolve();
      utterance.onerror = (event) => {
        reject(new Error(event.error || "Browser speech failed."));
      };

      window.setTimeout(() => {
        window.speechSynthesis.speak(utterance);
      }, 60);
    });
  }

  let activeSpeechAudio = null;
  let activeSpeechUrl = null;

  function stopActiveSpeech() {
    if (activeSpeechAudio) {
      activeSpeechAudio.pause();
      activeSpeechAudio = null;
    }

    if (activeSpeechUrl) {
      URL.revokeObjectURL(activeSpeechUrl);
      activeSpeechUrl = null;
    }

    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }

  async function playSpeechFromServer(text) {
    stopActiveSpeech();

    const response = await fetch("/api/speak", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });

    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      throw new Error(payload.error || `Could not load speech audio (${response.status}).`);
    }

    const blob = await response.blob();
    if (!blob.size) {
      throw new Error("Speech audio was empty.");
    }

    activeSpeechUrl = URL.createObjectURL(blob);
    activeSpeechAudio = new Audio(activeSpeechUrl);

    try {
      await activeSpeechAudio.play();
    } catch (error) {
      stopActiveSpeech();
      throw new Error("Could not play audio. Check your volume and browser sound settings.");
    }
  }

  async function playSpeech(text) {
    const cleaned = String(text || "").trim();
    if (!cleaned) {
      throw new Error("Nothing to speak.");
    }

    try {
      const health = await fetch("/api/health");
      if (health.ok) {
        const status = await health.json();
        if (status.aiEnabled) {
          await playSpeechFromServer(cleaned);
          return;
        }
      }
    } catch (error) {
      try {
        await speakWithBrowser(cleaned);
        return;
      } catch (browserError) {
        throw new Error(`${error.message} Browser speech also failed: ${browserError.message}`);
      }
    }

    await speakWithBrowser(cleaned);
  }

  function speakText(text) {
    return playSpeech(text);
  }

  function speakWord(word) {
    return playSpeech(word);
  }

  async function applyElevatedResult(result, ui) {
    const text = result.text || "";
    const vocabulary =
      Array.isArray(result.vocabulary) && result.vocabulary.length
        ? result.vocabulary
        : extractFallbackVocabulary(text);

    ui.vocabulary = vocabulary.map((item) => normalizeVocabularyItem(item));
    renderElevatedDisplay(text, ui.elevatedDisplay, ui.elevatedText);
    hideVocabularyCard(ui.vocabCard);
    ui.pronunciationStatus.textContent = "";
    setPronunciationFeedback(ui.pronunciationFeedback, []);
  }

  function clearElevatedStudy(ui) {
    ui.vocabulary = [];
    renderElevatedDisplay("", ui.elevatedDisplay, ui.elevatedText);
    hideVocabularyCard(ui.vocabCard);
    ui.pronunciationStatus.textContent = "";
    setPronunciationFeedback(ui.pronunciationFeedback, []);
  }

  async function checkRewriteWithAI(rewrite, model) {
    return postJSON("/api/rewrite-check", { rewrite, model });
  }

  function setButtonLoading(button, isLoading, loadingLabel) {
    if (!button.dataset.defaultLabel) {
      button.dataset.defaultLabel = button.textContent;
    }

    button.disabled = isLoading;
    button.classList.toggle("is-loading", isLoading);
    button.textContent = isLoading ? loadingLabel : button.dataset.defaultLabel;
  }

  function setAIStatus(statusElement, status) {
    if (!statusElement) {
      return;
    }

    statusElement.classList.remove("ai-status--enabled", "ai-status--disabled");

    if (status.aiEnabled) {
      statusElement.textContent = `AI feedback enabled (${status.model}).`;
      statusElement.classList.add("ai-status--enabled");
      return;
    }

    statusElement.textContent =
      "AI is off. Add OPENAI_API_KEY to .env and run npm start for AI corrections.";
    statusElement.classList.add("ai-status--disabled");
  }

  const ACCESSIBILITY_STORAGE_KEY = "dailyEnglishCoach.accessibilityMode";

  function isAccessibilityModeEnabled() {
    return document.documentElement.classList.contains("accessibility-mode");
  }

  function setAccessibilityMode(enabled) {
    document.documentElement.classList.toggle("accessibility-mode", enabled);

    try {
      localStorage.setItem(ACCESSIBILITY_STORAGE_KEY, enabled ? "on" : "off");
    } catch (error) {
      // Ignore storage errors in restricted browser modes.
    }
  }

  function syncAccessibilityToggle(button) {
    if (!button) {
      return;
    }

    const enabled = isAccessibilityModeEnabled();
    button.setAttribute("aria-pressed", enabled ? "true" : "false");
    button.textContent = enabled ? "Accessibility mode: On" : "Accessibility mode";
  }

  function initAccessibilityMode(toggleButton) {
    syncAccessibilityToggle(toggleButton);

    toggleButton.addEventListener("click", () => {
      const enabled = !isAccessibilityModeEnabled();
      setAccessibilityMode(enabled);
      syncAccessibilityToggle(toggleButton);
    });
  }

  function init() {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.addEventListener("voiceschanged", () => {
        window.speechSynthesis.getVoices();
      });
    }

    const originalText = document.querySelector("#originalText");
    const correctedDisplay = document.querySelector("#correctedDisplay");
    const correctedText = document.querySelector("#correctedText");
    const elevatedText = document.querySelector("#elevatedText");
    const rewriteText = document.querySelector("#rewriteText");
    const rewriteCorrection = document.querySelector("#rewriteCorrection");
    const correctionNotes = document.querySelector("#correctionNotes");
    const matchScore = document.querySelector("#matchScore");
    const matchMeter = document.querySelector("#matchMeter");
    const rewriteAdvice = document.querySelector("#rewriteAdvice");
    const aiStatus = document.querySelector("#aiStatus");
    const accessibilityToggle = document.querySelector("#accessibilityToggle");
    const elevatedDisplay = document.querySelector("#elevatedDisplay");
    const vocabCard = {
      panel: document.querySelector("#vocabCard"),
      word: document.querySelector("#vocabWord"),
      pronunciation: document.querySelector("#vocabPronunciation"),
      hearButton: document.querySelector("#hearWordButton"),
      definition: document.querySelector("#vocabDefinition"),
      synonyms: document.querySelector("#vocabSynonyms"),
      examples: document.querySelector("#vocabExamples"),
      close: document.querySelector("#vocabCardClose"),
    };
    const hearTextButton = document.querySelector("#hearTextButton");
    const readAloudButton = document.querySelector("#readAloudButton");
    const stopReadAloudButton = document.querySelector("#stopReadAloudButton");
    const pronunciationStatus = document.querySelector("#pronunciationStatus");
    const pronunciationFeedback = document.querySelector("#pronunciationFeedback");
    const studyUi = {
      elevatedDisplay,
      elevatedText,
      vocabulary: [],
      vocabCard,
      pronunciationStatus,
      pronunciationFeedback,
    };

    let mediaStream = null;
    let mediaRecorder = null;
    let audioChunks = [];
    let recordingMimeType = "audio/webm";
    let heardTranscript = "";
    let isRecording = false;

    renderElevatedDisplay("", elevatedDisplay, elevatedText);

    initAccessibilityMode(accessibilityToggle);

    vocabCard.close.addEventListener("click", () => {
      hideVocabularyCard(vocabCard);
    });

    vocabCard.hearButton.addEventListener("click", async () => {
      const word = vocabCard.panel.dataset.word || vocabCard.word.textContent;

      try {
        pronunciationStatus.textContent = `Playing pronunciation for "${word}"...`;
        await speakWord(word);
        pronunciationStatus.textContent = `Played pronunciation for "${word}".`;
      } catch (error) {
        pronunciationStatus.textContent = error.message;
      }
    });

    elevatedDisplay.addEventListener("click", async (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement) || !target.classList.contains("vocab-word")) {
        return;
      }

      const word = target.dataset.word || "";
      const cached = studyUi.vocabulary.find((item) => normalizeWord(item.word) === normalizeWord(word));

      if (cached && cached.definition && !cached.definition.startsWith("Tap with AI")) {
        showVocabularyCard(vocabCard, cached);
        return;
      }

      showVocabularyCard(vocabCard, {
        word,
        definition: "Looking up this word...",
        synonyms: [],
        examples: [],
      });

      try {
        if (await getAIEnabled()) {
          const result = await lookupVocabularyWithAI(word, elevatedText.value);
          const item = normalizeVocabularyItem(result, word);
          const cachedIndex = studyUi.vocabulary.findIndex(
            (entry) => normalizeWord(entry.word) === normalizeWord(word),
          );

          if (cachedIndex >= 0) {
            studyUi.vocabulary[cachedIndex] = item;
          } else {
            studyUi.vocabulary.push(item);
          }

          showVocabularyCard(vocabCard, item);
          return;
        }

        showVocabularyCard(vocabCard, {
          word,
          definition: "Enable AI to see an English definition, synonyms, and examples for this word.",
          synonyms: [],
          examples: [],
        });
      } catch (error) {
        showVocabularyCard(vocabCard, {
          word,
          definition: `Could not look up this word: ${error.message}`,
          synonyms: [],
          examples: [],
        });
      }
    });

    function getHeardTranscript() {
      return heardTranscript.replace(/\s+/g, " ").trim();
    }

    async function finishPronunciationCheck() {
      const target = elevatedText.value.trim();
      const heard = getHeardTranscript();

      if (!target) {
        pronunciationStatus.textContent = "Generate a suggested version before reading aloud.";
        return;
      }

      if (!heard) {
        pronunciationStatus.textContent = "No speech was detected. Try again and speak clearly.";
        setPronunciationFeedback(pronunciationFeedback, [
          "Read the full suggested text aloud for at least a few seconds before tapping Stop & check.",
          "Use Chrome or Edge, allow microphone access, and reduce background noise.",
        ]);
        return;
      }

      pronunciationStatus.textContent = "Checking pronunciation...";

      try {
        if (await getAIEnabled()) {
          const result = await checkPronunciationWithAI(target, heard);
          pronunciationStatus.textContent = `${result.score}% clear · ${result.summary || "Pronunciation feedback ready."}`;
          setPronunciationFeedback(
            pronunciationFeedback,
            (result.feedback || []).map((item) => {
              if (typeof item === "string") {
                return item;
              }
              return `${item.word}: ${item.issue} ${item.tip}`.trim();
            }),
          );
          return;
        }

        const fallback = buildLocalPronunciationFeedback(target, heard);
        pronunciationStatus.textContent = `${fallback.score}% clear · ${fallback.summary}`;
        setPronunciationFeedback(pronunciationFeedback, fallback.feedback);
      } catch (error) {
        const fallback = buildLocalPronunciationFeedback(target, heard);
        pronunciationStatus.textContent = `${fallback.score}% clear · ${fallback.summary}`;
        setPronunciationFeedback(pronunciationFeedback, [
          `AI unavailable: ${error.message}`,
          ...fallback.feedback,
        ]);
      }
    }

    function resetSpeechUi() {
      isRecording = false;
      readAloudButton.hidden = false;
      stopReadAloudButton.hidden = true;
      setButtonLoading(stopReadAloudButton, false, "Checking...");
    }

    function cleanupRecording() {
      if (mediaRecorder && mediaRecorder.state !== "inactive") {
        try {
          mediaRecorder.stop();
        } catch (error) {
          // Ignore stop errors when the recorder already ended.
        }
      }

      if (mediaStream) {
        mediaStream.getTracks().forEach((track) => track.stop());
        mediaStream = null;
      }

      mediaRecorder = null;
      audioChunks = [];
    }

    async function startRecording() {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
        throw new Error("Audio recording is not supported in this browser. Try Chrome or Edge.");
      }

      cleanupRecording();
      mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
        },
      });

      recordingMimeType = getSupportedRecordingMimeType();
      mediaRecorder = recordingMimeType
        ? new MediaRecorder(mediaStream, { mimeType: recordingMimeType })
        : new MediaRecorder(mediaStream);
      recordingMimeType = mediaRecorder.mimeType || recordingMimeType || "audio/webm";
      audioChunks = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunks.push(event.data);
        }
      };

      mediaRecorder.start(250);
      isRecording = true;
    }

    async function stopRecordingAndTranscribe() {
      if (!mediaRecorder || mediaRecorder.state === "inactive") {
        throw new Error("No recording in progress.");
      }

      const recorder = mediaRecorder;
      const mimeType = recordingMimeType;

      const blob = await new Promise((resolve, reject) => {
        recorder.onstop = () => {
          if (mediaStream) {
            mediaStream.getTracks().forEach((track) => track.stop());
            mediaStream = null;
          }

          const recorded = new Blob(audioChunks, { type: mimeType });
          audioChunks = [];
          mediaRecorder = null;

          if (recorded.size < 1000) {
            reject(new Error("Recording was too short. Read for at least a few seconds."));
            return;
          }

          resolve(recorded);
        };

        recorder.onerror = () => {
          reject(new Error("Recording failed. Try again."));
        };

        recorder.stop();
      });

      if (!(await getAIEnabled())) {
        throw new Error("AI transcription requires OPENAI_API_KEY in .env.");
      }

      const audioBase64 = await blobToBase64(blob);
      const result = await transcribeRecordingWithAI(audioBase64, mimeType);
      return result.text || "";
    }

    hearTextButton.addEventListener("click", async () => {
      const text = elevatedText.value.trim();

      if (!text) {
        pronunciationStatus.textContent = "Generate a suggested version before listening.";
        return;
      }

      try {
        pronunciationStatus.textContent = "Playing the suggested text...";
        await speakText(text);
        pronunciationStatus.textContent = "Played the suggested text. Now try reading it aloud.";
      } catch (error) {
        pronunciationStatus.textContent = error.message;
      }
    });

    readAloudButton.addEventListener("click", async () => {
      if (!elevatedText.value.trim()) {
        pronunciationStatus.textContent = "Generate a suggested version before reading aloud.";
        return;
      }

      try {
        await startRecording();
        heardTranscript = "";
        readAloudButton.hidden = true;
        stopReadAloudButton.hidden = false;
        pronunciationStatus.textContent =
          "Recording... read the suggested text aloud, then tap Stop & check.";
        setPronunciationFeedback(pronunciationFeedback, [
          "Speak clearly for at least a few seconds. Your reading will be transcribed with AI.",
        ]);
      } catch (error) {
        cleanupRecording();
        resetSpeechUi();
        pronunciationStatus.textContent = error.message;
        setPronunciationFeedback(pronunciationFeedback, [
          "Allow microphone access for localhost in your browser settings, then try again.",
        ]);
      }
    });

    stopReadAloudButton.addEventListener("click", async () => {
      if (!isRecording) {
        return;
      }

      setButtonLoading(stopReadAloudButton, true, "Checking...");
      pronunciationStatus.textContent = "Transcribing your reading...";
      setPronunciationFeedback(pronunciationFeedback, []);

      try {
        heardTranscript = await stopRecordingAndTranscribe();
        resetSpeechUi();
        pronunciationStatus.textContent = `Heard: "${heardTranscript}"`;
        await finishPronunciationCheck();
      } catch (error) {
        cleanupRecording();
        resetSpeechUi();
        pronunciationStatus.textContent = error.message;
        setPronunciationFeedback(pronunciationFeedback, [
          "Read the full suggested text aloud, wait a few seconds, then tap Stop & check again.",
        ]);
      }
    });

    async function getAIEnabled() {
      try {
        const status = await fetchAIStatus();
        setAIStatus(aiStatus, status);
        return Boolean(status.aiEnabled);
      } catch {
        setAIStatus(aiStatus, { aiEnabled: false, model: null });
        return false;
      }
    }

    getAIEnabled();

    renderCorrectedDisplay("", "", correctedDisplay, correctedText);

    document.querySelector("#sampleButton").addEventListener("click", () => {
      originalText.value = sampleText;
      renderCorrectedDisplay("", "", correctedDisplay, correctedText);
      clearElevatedStudy(studyUi);
      rewriteText.value = "";
      rewriteCorrection.value = "";
      rewriteAdvice.textContent = "";
      matchScore.textContent = "0%";
      matchMeter.style.width = "0%";
      setNotes(correctionNotes, ["Sample loaded. Now run the correction step."]);
    });

    document.querySelector("#printStepOneButton").addEventListener("click", () => {
      const original = originalText.value.trim();
      if (!original) {
        setNotes(correctionNotes, [
          "Write your report first, then print section 1.",
        ]);
        originalText.focus();
        return;
      }

      const printOriginal = document.querySelector("#printOriginalText");
      if (printOriginal) {
        printOriginal.textContent = originalText.value;
      }

      const printDate = document.querySelector("#printStepOneDate");
      if (printDate) {
        printDate.textContent = new Date().toLocaleString(undefined, {
          dateStyle: "medium",
          timeStyle: "short",
        });
      }

      const cleanup = () => {
        document.body.classList.remove("print-step-one");
        window.removeEventListener("afterprint", cleanup);
      };

      document.body.classList.add("print-step-one");
      window.addEventListener("afterprint", cleanup);
      window.print();
      setTimeout(cleanup, 1000);
    });

    document.querySelector("#correctButton").addEventListener("click", async () => {
      const button = document.querySelector("#correctButton");
      setButtonLoading(button, true, "Correcting...");

      try {
        if (await getAIEnabled()) {
          const result = await correctWritingWithAI(originalText.value);
          renderCorrectedDisplay(
            originalText.value,
            result.text || "",
            correctedDisplay,
            correctedText,
            result.changes || [],
          );
          setNotes(correctionNotes, result.notes?.length ? result.notes : ["AI correction complete."]);
          return;
        }

        const result = correctWriting(originalText.value);
        renderCorrectedDisplay(
          originalText.value,
          result.text,
          correctedDisplay,
          correctedText,
          result.changes,
        );
        setNotes(correctionNotes, result.notes);
      } catch (error) {
        const fallback = correctWriting(originalText.value);
        renderCorrectedDisplay(
          originalText.value,
          fallback.text,
          correctedDisplay,
          correctedText,
          fallback.changes,
        );
        setNotes(correctionNotes, [
          `AI unavailable: ${error.message}. Used rule-based fallback.`,
          ...fallback.notes,
        ]);
      } finally {
        setButtonLoading(button, false, "Correcting...");
      }
    });

    document.querySelector("#elevateButton").addEventListener("click", async () => {
      const button = document.querySelector("#elevateButton");
      const source = correctedText.value || originalText.value;
      setButtonLoading(button, true, "Generating...");

      try {
        if (await getAIEnabled()) {
          const corrected = await correctWritingWithAI(source);
          renderCorrectedDisplay(
            source,
            corrected.text || source,
            correctedDisplay,
            correctedText,
            corrected.changes || [],
          );
          setNotes(
            correctionNotes,
            corrected.notes?.length ? corrected.notes : ["AI correction complete."],
          );
          await applyElevatedResult(
            await makeHigherLevelWithAI(corrected.text || source),
            studyUi,
          );
          return;
        }

        const result = correctWriting(source);
        renderCorrectedDisplay(
          source,
          result.text,
          correctedDisplay,
          correctedText,
          result.changes,
        );
        setNotes(correctionNotes, result.notes);
        await applyElevatedResult(
          {
            text: makeHigherLevel(result.text),
            vocabulary: extractFallbackVocabulary(makeHigherLevel(result.text)),
          },
          studyUi,
        );
      } catch (error) {
        const result = correctWriting(source);
        renderCorrectedDisplay(
          source,
          result.text,
          correctedDisplay,
          correctedText,
          result.changes,
        );
        setNotes(correctionNotes, [
          `AI unavailable: ${error.message}. Used rule-based fallback.`,
          ...result.notes,
        ]);
        await applyElevatedResult(
          {
            text: makeHigherLevel(result.text),
            vocabulary: extractFallbackVocabulary(makeHigherLevel(result.text)),
          },
          studyUi,
        );
      } finally {
        setButtonLoading(button, false, "Generating...");
      }
    });

    document.querySelector("#checkRewriteButton").addEventListener("click", async () => {
      const button = document.querySelector("#checkRewriteButton");
      const model = elevatedText.value || makeHigherLevel(correctedText.value || originalText.value);
      elevatedText.value = model;
      setButtonLoading(button, true, "Checking...");

      try {
        if (await getAIEnabled()) {
          const result = await checkRewriteWithAI(rewriteText.value, model);
          rewriteCorrection.value = result.corrected || "";
          matchScore.textContent = `${result.percent}%`;
          matchMeter.style.width = `${Math.min(result.percent, 100)}%`;
          rewriteAdvice.textContent = result.advice || "";
          return;
        }

        const corrected = correctWriting(rewriteText.value).text;
        const similarity = calculateSimilarity(rewriteText.value, model);

        rewriteCorrection.value = corrected;
        matchScore.textContent = `${similarity.percent}%`;
        matchMeter.style.width = `${Math.min(similarity.percent, 100)}%`;
        rewriteAdvice.textContent = buildRewriteAdvice(
          rewriteText.value,
          model,
          corrected,
        );
      } catch (error) {
        const corrected = correctWriting(rewriteText.value).text;
        const similarity = calculateSimilarity(rewriteText.value, model);

        rewriteCorrection.value = corrected;
        matchScore.textContent = `${similarity.percent}%`;
        matchMeter.style.width = `${Math.min(similarity.percent, 100)}%`;
        rewriteAdvice.textContent = `${error.message} Used rule-based fallback. ${buildRewriteAdvice(
          rewriteText.value,
          model,
          corrected,
        )}`;
      } finally {
        setButtonLoading(button, false, "Checking...");
      }
    });
  }

  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", init);
  }

  return {
    buildRewriteAdvice,
    calculateSimilarity,
    correctWriting,
    makeHigherLevel,
    markCorrections,
    sampleText,
    tokenize,
  };
})();

if (typeof module !== "undefined") {
  module.exports = DailyEnglishCoach;
}
