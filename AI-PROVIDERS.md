# Jetgo v2.3 AI Control Centre

All eight connections start off. Existing keys stay stored. Device translation, bundled phrases and available local voices can still work without cloud AI.

## Setup

1. Use a dedicated provider account or project that cannot incur paid overages. Verify its model, region, billing, data use and hard limits in the provider console. If you cannot confirm a hard stop, leave it disabled. Budget emails and Jetgo counters alone cannot prevent external charges.
2. Rotate credentials previously shared in chat. Add only the required sensitive server variables to the Jetgo production project and redeploy. Never put keys in public client variables, repository files or screenshots.
3. In Admin → AI Control Centre, select verified connections, set conservative limits and arrange priority. Confirm the free-only check and save with administrator authentication. Refresh the app. Replacing credentials requires new approval.
4. Test one enabled service at a time. Tests send a sample request and use quota. For Gemini, also try speech separately from Translate with an eligible account. Verify usage in the provider console before expanding access.

| Connection | Server variables | Tasks |
| --- | --- | --- |
| [Groq](https://console.groq.com/docs/models) | GROQ_API_KEY | Text, planning, interface, writing |
| [Gemini](https://ai.google.dev/gemini-api/docs/pricing) | GEMINI_API_KEY | Text, planning, interface, writing, media, speech |
| [Azure Translator](https://learn.microsoft.com/en-us/azure/ai-services/translator/text-translation/reference/v3/translate) | AZURE_TRANSLATOR_KEY, AZURE_TRANSLATOR_REGION | Translation |
| [Azure Speech](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/rest-text-to-speech) | AZURE_SPEECH_KEY, AZURE_SPEECH_REGION | Speech |
| [Workers AI](https://developers.cloudflare.com/workers-ai/configuration/open-ai-compatibility/) | CLOUDFLARE_AI_TOKEN, CLOUDFLARE_ACCOUNT_ID | Text, planning, interface, writing |
| [OpenRouter](https://openrouter.ai/collections/free-models) | OPENROUTER_API_KEY | Free router only, text, planning, interface, writing |
| [Cloud Translation](https://docs.cloud.google.com/translate/docs/reference/rest/v2/translate) | GOOGLE_TRANSLATE_API_KEY | Translation |
| [Cloud Text-to-Speech](https://docs.cloud.google.com/text-to-speech/docs/reference/rest/v1/text/synthesize) | GOOGLE_TTS_API_KEY | Speech |

## Routing and recovery

Automatic switching may send the same content to several approved processors. Review privacy obligations before enabling them. Only compatible providers are eligible. Gemini preference changes priority and cannot buy additional quota. Media requires Gemini. No paid fallback or background retry runs when options run out.

The dashboard counts Jetgo attempts over a rolling 24 hours. Failed attempts consume site capacity. A translation with a reference language can involve multiple upstream requests. Character reservations for dedicated translation and speech services cover 31 days. Provider accounting can differ. Refresh status after errors and check the pause time before retrying. Gemini voice throttling is tracked separately from text. Disable a connection and save to stop new requests. Revoke compromised credentials at the source immediately.

## Jetgo 2.4

Reviewer accounts share the site's remaining provider allowance without the traveler daily category or five-call application throttle. The provider's own restrictions, site caps, safety checks and transport throttles still apply. Saving a single Groq key in Admin requires authenticated staff access, password confirmation and a configured vault. Disable Groq first. The encrypted key overrides the environment key and stays disabled until separately approved. Rotate at the issuer and save the replacement here. Do not pool free accounts to exceed service limits.

## Natural voice

Translate → Natural voice runs locally in a module worker via ONNX Runtime Web. It supports up to 240 characters. Thai uses [MakHamTTS](https://github.com/wannaphong/MakHamTTS/tree/main/webdemo) (Apache 2.0). The other 31 languages use [Supertonic 3](https://huggingface.co/Supertone/supertonic-3) with the [INT8 conversion](https://huggingface.co/soniqo/Supertonic-3-ONNX-INT8/tree/11f5965fd0bc7dfb191a16d83772fc658a3c03d8), F1 style and the [MIT web helper](https://github.com/supertone-inc/supertonic/tree/main/web) adapted for local modules. The model is subject to the included OpenRAIL-M terms including Attachment A. Model and code licenses are shipped under /voicekit/. Do not use generated speech for medical advice or consequential decisions.

The browser loads only the selected model after opt-in. Download and processing time vary by device. The browser may evict cached assets. Live server speech, standard recordings and browser voices are separate paths. Generating a clip uses no inference API. Serving model files uses hosting bandwidth.
