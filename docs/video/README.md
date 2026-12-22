# The setup videos

Two short films for somebody who has never opened a terminal, with a spoken
voice and captions on the picture. Both lead to the same app. Pick one.

| | Watch | The same in writing |
| --- | --- | --- |
| **Do each step yourself** | [Build your own church app](build-your-own.mp4), under seven minutes | [START-HERE.md](../START-HERE.md) |
| **Let an AI assistant do the typing** | [Build your church app with AI](build-with-ai.mp4), about five minutes | [AI-SETUP-GUIDE.md](../AI-SETUP-GUIDE.md), with every message to copy |

**To keep one or send it to somebody**, open it and press **Download raw file**
(the arrow pointing down). Each is an ordinary MP4 under 10 MB, so it can be
sent in most messaging apps.

- The app's screens are the real app with its own sample people.
- The terminal lines are drawn, with made-up addresses and no real key.
- The AI's answers are examples. No product is recommended over another.
- The voice is a computer's, not a person's.

## What is in this folder

| File | What it is |
| --- | --- |
| `build-your-own.mjs`, `build-with-ai.mjs` | Every sentence and everything shown. **Edit these** |
| `page.html` | How a scene is drawn |
| `make.mjs` | Makes a video from its script |
| `*.mp4` | The videos |
| `*.srt` | Their captions, to upload beside them or to translate |
| `*.jpg` | The pictures that link to them |

## Making one again

When a step in a guide changes, change the script to match.
`tests/the-setup-video-matches-the-guide.mjs` fails until the two agree and the
captions have been made again.

You need `ffmpeg`, [Piper](https://github.com/OHF-Voice/piper1-gpl)
(`pip install piper-tts==1.3.0`) and its **ljspeech, high** voice: the `.onnx`
file and the `.onnx.json` beside it, from
[rhasspy/piper-voices](https://huggingface.co/rhasspy/piper-voices/tree/main/en/en_US/ljspeech/high).
The recordings behind that voice are in the public domain. Neither is kept in
this repository. Then:

```bash
npm run build
PIPER=/path/to/piper VOICE=/path/to/en_US-ljspeech-high.onnx node docs/video/make.mjs build-your-own
```

It takes several minutes. Watch the whole film before committing it, with the
sound on and then with it off.
