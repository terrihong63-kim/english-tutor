#!/usr/bin/env python3
"""Local server for Daily English Report Coach with OpenAI-backed API routes."""

from __future__ import annotations

import base64
import json
import os
import re
import sys
import uuid
import urllib.error
import urllib.request
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PORT = int(os.environ.get("PORT", "8080"))
MODEL = os.environ.get("OPENAI_MODEL", "gpt-4o-mini")
API_KEY = os.environ.get("OPENAI_API_KEY", "")

MIME_TYPES = {
    ".css": "text/css; charset=utf-8",
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
}


def load_dotenv(path: Path) -> None:
    if not path.exists():
        return

    for line in path.read_text(encoding="utf-8").splitlines():
        stripped = line.strip()
        if not stripped or stripped.startswith("#") or "=" not in stripped:
            continue
        key, value = stripped.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


load_dotenv(ROOT / ".env")
PORT = int(os.environ.get("PORT", "8080"))
MODEL = os.environ.get("OPENAI_MODEL", "gpt-4o-mini")
API_KEY = os.environ.get("OPENAI_API_KEY", "")


def call_openai(system_prompt: str, user_prompt: str) -> dict:
    if not API_KEY:
        raise RuntimeError("OPENAI_API_KEY is not configured")

    payload = {
        "model": MODEL,
        "temperature": 0.3,
        "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
    }

    request = urllib.request.Request(
        "https://api.openai.com/v1/chat/completions",
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {API_KEY}",
            "Content-Type": "application/json",
        },
        method="POST",
    )

    try:
        with urllib.request.urlopen(request) as response:
            body = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as error:
        detail = error.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"OpenAI request failed ({error.code}): {detail}") from error

    content = body.get("choices", [{}])[0].get("message", {}).get("content")
    if not content:
        raise RuntimeError("OpenAI returned an empty response")

    return json.loads(content)


def correct_text(text: str) -> dict:
    return call_openai(
        " ".join(
            [
                "You are an English writing coach for daily reports.",
                "Correct grammar, spelling, punctuation, word choice, and awkward phrasing.",
                "Preserve the writer's meaning and tone.",
                'Return JSON: {"text":"corrected writing","notes":["short explanation of each major change"],"changes":[{"before":"original phrase","after":"corrected phrase","note":"short explanation"}]}.',
                "Include one changes entry for each major edit, with before/after text copied exactly from the writing.",
                "Keep notes and change explanations concise, practical, and specific.",
            ]
        ),
        text,
    )


def elevate_text(text: str) -> dict:
    return call_openai(
        " ".join(
            [
                "You are an English writing coach helping learners study stronger daily reports.",
                "Rewrite the text in more interpretive, higher-level English.",
                "Use richer vocabulary, smoother transitions, and a brief reflective closing sentence.",
                "Preserve the original meaning.",
                "Pick 4-8 useful elevated vocabulary words that actually appear in the rewrite.",
                'Return JSON: {"text":"elevated version","vocabulary":[{"word":"word","definition":"simple English definition","pronunciation":"simple syllable guide like in-TUR-pruh-tiv","synonyms":["synonym 1","synonym 2"],"examples":["example sentence 1","example sentence 2","example sentence 3"]}]}.',
                "Give exactly 2-3 example sentences, 2-3 synonyms, and one easy pronunciation guide for each vocabulary item.",
            ]
        ),
        text,
    )


def define_vocabulary(word: str, context: str) -> dict:
    return call_openai(
        " ".join(
            [
                "You are an English vocabulary coach.",
                "Explain the word in plain English for an English learner.",
                "Give 2-3 short example sentences, 2-3 useful synonyms, and one simple pronunciation guide.",
                'Return JSON: {"word":"word","definition":"English definition","pronunciation":"simple syllable guide like in-TUR-pruh-tiv","synonyms":["synonym 1","synonym 2"],"examples":["example sentence 1","example sentence 2","example sentence 3"]}.',
            ]
        ),
        f"Word: {word}\nContext sentence: {context}",
    )


def check_pronunciation(target: str, heard: str) -> dict:
    return call_openai(
        " ".join(
            [
                "You are an English pronunciation coach.",
                "Compare what the learner should read aloud with what speech recognition heard.",
                "Identify likely mispronounced, skipped, or unclear words.",
                "Give practical pronunciation tips using simple English and rough phonetic hints when helpful.",
                'Return JSON: {"score":0-100,"summary":"one sentence overview","feedback":[{"word":"target word","issue":"what went wrong","tip":"how to say it better"}]}.',
                "Keep feedback focused on the most important 3-8 issues.",
            ]
        ),
        f"Target text:\n{target}\n\nSpeech recognition heard:\n{heard}",
    )


def build_multipart_form(fields: dict, files: dict) -> tuple[bytes, str]:
    boundary = f"coach-{uuid.uuid4().hex}"
    chunks: list[bytes] = []

    for name, value in fields.items():
        chunks.extend(
            [
                f"--{boundary}\r\n".encode(),
                f'Content-Disposition: form-data; name="{name}"\r\n\r\n'.encode(),
                str(value).encode(),
                b"\r\n",
            ]
        )

    for name, (filename, content, content_type) in files.items():
        chunks.extend(
            [
                f"--{boundary}\r\n".encode(),
                f'Content-Disposition: form-data; name="{name}"; filename="{filename}"\r\n'.encode(),
                f"Content-Type: {content_type}\r\n\r\n".encode(),
                content,
                b"\r\n",
            ]
        )

    chunks.append(f"--{boundary}--\r\n".encode())
    return b"".join(chunks), f"multipart/form-data; boundary={boundary}"


def transcribe_audio(audio_b64: str, mime_type: str) -> str:
    if not API_KEY:
        raise RuntimeError("OPENAI_API_KEY is not configured")

    audio_bytes = base64.b64decode(audio_b64)
    if len(audio_bytes) < 1000:
        raise RuntimeError("Recording was too short. Read for at least a few seconds.")

    mime_type = mime_type or "audio/webm"
    filename = "reading.webm"
    content_type = "audio/webm"

    if "mp4" in mime_type or "aac" in mime_type or "m4a" in mime_type:
        filename = "reading.mp4"
        content_type = "audio/mp4"
    elif "wav" in mime_type:
        filename = "reading.wav"
        content_type = "audio/wav"
    elif "ogg" in mime_type:
        filename = "reading.ogg"
        content_type = "audio/ogg"

    body, content_type_header = build_multipart_form(
        {"model": "whisper-1", "language": "en"},
        {"file": (filename, audio_bytes, content_type)},
    )

    request = urllib.request.Request(
        "https://api.openai.com/v1/audio/transcriptions",
        data=body,
        headers={
            "Authorization": f"Bearer {API_KEY}",
            "Content-Type": content_type_header,
        },
        method="POST",
    )

    try:
        with urllib.request.urlopen(request) as response:
            payload = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as error:
        detail = error.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"Transcription failed ({error.code}): {detail}") from error

    text = payload.get("text", "").strip()
    if not text:
        raise RuntimeError("No speech was detected in the recording. Try again in a quiet room.")

    return text


def speak_text(text: str) -> bytes:
    if not API_KEY:
        raise RuntimeError("OPENAI_API_KEY is not configured")

    cleaned = text.strip()
    if not cleaned:
        raise RuntimeError("Nothing to speak.")

    payload = json.dumps(
        {
            "model": "tts-1",
            "input": cleaned,
            "voice": "nova",
            "response_format": "mp3",
        }
    ).encode("utf-8")

    request = urllib.request.Request(
        "https://api.openai.com/v1/audio/speech",
        data=payload,
        headers={
            "Authorization": f"Bearer {API_KEY}",
            "Content-Type": "application/json",
        },
        method="POST",
    )

    try:
        with urllib.request.urlopen(request) as response:
            audio = response.read()
    except urllib.error.HTTPError as error:
        detail = error.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"Speech request failed ({error.code}): {detail}") from error

    if not audio:
        raise RuntimeError("Speech audio was empty.")

    return audio


def review_rewrite(rewrite: str, model: str) -> dict:
    return call_openai(
        " ".join(
            [
                "You are an English writing coach reviewing a learner rewrite.",
                "Compare the learner rewrite with the model answer.",
                "Correct the learner rewrite for grammar and clarity.",
                "Give practical advice for another rewrite.",
                'Return JSON: {"corrected":"grammar-correct rewrite","advice":"specific next-step feedback","percent":0-100}.',
                "Percent should estimate how closely the rewrite matches the model in meaning, structure, and tone.",
            ]
        ),
        f"Model answer:\n{model}\n\nLearner rewrite:\n{rewrite}",
    )


class CoachHandler(BaseHTTPRequestHandler):
    server_version = "DailyEnglishCoach/1.0"

    def log_message(self, format: str, *args) -> None:
        sys.stderr.write("%s - - [%s] %s\n" % (self.address_string(), self.log_date_time_string(), format % args))

    def send_json(self, status: int, payload: dict) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def send_bytes(self, status: int, body: bytes, content_type: str) -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def read_json(self) -> dict:
        length = int(self.headers.get("Content-Length", "0"))
        if length == 0:
            return {}
        return json.loads(self.rfile.read(length).decode("utf-8"))

    def serve_static(self, relative_path: str) -> None:
        file_path = (ROOT / relative_path.lstrip("/")).resolve()

        if not str(file_path).startswith(str(ROOT)):
            self.send_json(HTTPStatus.FORBIDDEN, {"error": "Forbidden"})
            return

        if not file_path.exists() or not file_path.is_file():
            self.send_json(HTTPStatus.NOT_FOUND, {"error": "Not found"})
            return

        body = file_path.read_bytes()
        content_type = MIME_TYPES.get(file_path.suffix, "application/octet-stream")
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self) -> None:
        path = re.sub(r"\?.*$", "", self.path)

        if path == "/api/health":
            self.send_json(
                HTTPStatus.OK,
                {"aiEnabled": bool(API_KEY), "model": MODEL},
            )
            return

        relative_path = "index.html" if path == "/" else path.lstrip("/")
        self.serve_static(relative_path)

    def do_POST(self) -> None:
        path = re.sub(r"\?.*$", "", self.path)

        try:
            body = self.read_json()

            if path == "/api/correct":
                result = correct_text(body.get("text", ""))
                self.send_json(
                    HTTPStatus.OK,
                    {
                        "text": result.get("text", ""),
                        "notes": result.get("notes", []) if isinstance(result.get("notes"), list) else [],
                        "changes": result.get("changes", []) if isinstance(result.get("changes"), list) else [],
                    },
                )
                return

            if path == "/api/elevate":
                result = elevate_text(body.get("text", ""))
                raw_vocabulary = result.get("vocabulary", [])
                vocabulary = []
                if isinstance(raw_vocabulary, list):
                    for item in raw_vocabulary:
                        if not isinstance(item, dict):
                            continue
                        examples = item.get("examples", [])
                        if not isinstance(examples, list):
                            examples = [item.get("example", "")] if item.get("example") else []
                        synonyms = item.get("synonyms", [])
                        if not isinstance(synonyms, list):
                            synonyms = []
                        vocabulary.append(
                            {
                                "word": item.get("word", ""),
                                "definition": item.get("definition", ""),
                                "pronunciation": item.get("pronunciation", ""),
                                "synonyms": [value for value in synonyms if value][:3],
                                "examples": [value for value in examples if value][:3],
                            }
                        )
                self.send_json(
                    HTTPStatus.OK,
                    {
                        "text": result.get("text", ""),
                        "vocabulary": vocabulary,
                    },
                )
                return

            if path == "/api/vocabulary":
                result = define_vocabulary(body.get("word", ""), body.get("context", ""))
                examples = result.get("examples", [])
                if not isinstance(examples, list):
                    examples = [result.get("example", "")] if result.get("example") else []
                synonyms = result.get("synonyms", [])
                if not isinstance(synonyms, list):
                    synonyms = []
                self.send_json(
                    HTTPStatus.OK,
                    {
                        "word": result.get("word", body.get("word", "")),
                        "definition": result.get("definition", ""),
                        "pronunciation": result.get("pronunciation", ""),
                        "synonyms": synonyms,
                        "examples": [item for item in examples if item][:3],
                    },
                )
                return

            if path == "/api/pronunciation-check":
                result = check_pronunciation(body.get("target", ""), body.get("heard", ""))
                feedback = result.get("feedback", [])
                if not isinstance(feedback, list):
                    feedback = []
                score = result.get("score", 0)
                if not isinstance(score, (int, float)):
                    score = 0
                self.send_json(
                    HTTPStatus.OK,
                    {
                        "score": max(0, min(100, round(score))),
                        "summary": result.get("summary", ""),
                        "feedback": feedback,
                    },
                )
                return

            if path == "/api/transcribe":
                text = transcribe_audio(body.get("audio", ""), body.get("mimeType", "audio/webm"))
                self.send_json(HTTPStatus.OK, {"text": text})
                return

            if path == "/api/speak":
                audio = speak_text(body.get("text", ""))
                self.send_bytes(HTTPStatus.OK, audio, "audio/mpeg")
                return

            if path == "/api/rewrite-check":
                result = review_rewrite(body.get("rewrite", ""), body.get("model", ""))
                percent = result.get("percent", 0)
                if not isinstance(percent, (int, float)):
                    percent = 0
                self.send_json(
                    HTTPStatus.OK,
                    {
                        "corrected": result.get("corrected", ""),
                        "advice": result.get("advice", ""),
                        "percent": max(0, min(100, round(percent))),
                    },
                )
                return

            self.send_json(HTTPStatus.NOT_FOUND, {"error": "Not found"})
        except Exception as error:
            self.send_json(HTTPStatus.INTERNAL_SERVER_ERROR, {"error": str(error)})


def main() -> None:
    server = ThreadingHTTPServer(("127.0.0.1", PORT), CoachHandler)
    print(f"Daily English Report Coach running at http://localhost:{PORT}")
    if API_KEY:
        print(f"AI corrections enabled ({MODEL}).")
    else:
        print("AI disabled: set OPENAI_API_KEY in .env to enable corrections.")

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped.")
        server.server_close()


if __name__ == "__main__":
    main()
