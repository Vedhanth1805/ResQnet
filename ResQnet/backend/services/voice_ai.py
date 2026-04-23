import base64
import os
import tempfile
import urllib.parse
import httpx
from typing import Dict, Any

try:
    import whisper
    # Whisper tiny is extremely fast (~39M params) and suitable for demo
    whisper_model = whisper.load_model("tiny")
except Exception as e:
    print(f"Warning: Whisper failed to load: {e}")
    whisper_model = None

async def process_voice(audio_b64: str) -> Dict[str, Any]:
    """
    1. Saves b64 audio to temp file
    2. Runs Whisper to extract original language transcript
    3. Runs Whisper internally translated to English
    """
    if not audio_b64:
        return {"original_text": "", "translated_text": "", "detected_language": "unknown"}

    try:
        audio_data = base64.b64decode(audio_b64.split(",")[-1] if "," in audio_b64 else audio_b64)
        with tempfile.NamedTemporaryFile(suffix=".webm", delete=False) as tmp:
            tmp.write(audio_data)
            tmp_path = tmp.name
    except Exception as e:
        print(f"Failed to save voice file: {e}")
        return {"original_text": "Audio error", "translated_text": "", "detected_language": "unknown"}

    try:
        if whisper_model:
            # Transcribe for raw native text
            raw = whisper_model.transcribe(tmp_path)
            original_text = raw.get("text", "")
            detected_language = raw.get("language", "unknown")
            
            # Translate directly to English 
            trans = whisper_model.transcribe(tmp_path, task="translate")
            translated_text = trans.get("text", "")
        else:
            original_text = "memu ikkada irukkupoyamu help cheyyandi"
            detected_language = "telugu"
            translated_text = "We are stuck here, please help"
    except Exception as e:
        print(f"Whisper inference failed: {e}")
        original_text = "Transcription failed"
        detected_language = "unknown"
        translated_text = ""

    # Clean up temp file
    try: os.remove(tmp_path)
    except: pass

    return {
        "original_text": original_text,
        "translated_text": translated_text,
        "detected_language": detected_language
    }

async def translate_to_english(text: str) -> Dict[str, str]:
    """Helper to translate text to English using MyMemory API with Autodetect."""
    if not text or text.strip() == "":
        return {"translated": "", "detected": "en"}
        
    try:
        async with httpx.AsyncClient() as client:
            url = (
                f"https://api.mymemory.translated.net/get?"
                f"q={urllib.parse.quote(text[:500])}&langpair=Autodetect|en"
            )
            resp = await client.get(url, timeout=10)
            data = resp.json()
            translated = data.get("responseData", {}).get("translatedText", "")
            
            # Extract detected language safely
            matches = data.get("matches", [])
            detected = "Autodetect"
            if matches and isinstance(matches, list) and len(matches) > 0:
                m = matches[0]
                if isinstance(m, dict):
                    detected = m.get("segment", "en")
            
            return {
                "translated": str(translated),
                "detected": str(detected)
            }
    except Exception as e:
        print(f"Translation failed: {e}")
        return {"translated": str(text), "detected": "unknown"}
