"""DeepSeek Messages backend shared by tool-assisted and model-only runs."""
import os

from anthropic import Anthropic
from llm.base import LLMBackend, LLMResult


class DeepSeekBackend(LLMBackend):
    _model_id = "deepseek-flash"

    def __init__(self):
        key = os.environ.get("DEEPSEEK_API_KEY")
        if not key:
            raise ValueError("Set DEEPSEEK_API_KEY in the local benchmark process environment")
        self.client = Anthropic(api_key=key, base_url="https://api.deepseek.com/anthropic", timeout=90, max_retries=1)
        self.served_models = set()

    def generate(self, prompt, temperature=0.0):
        return self.generate_with_usage(prompt, temperature).text

    def generate_with_usage(self, prompt, temperature=0.0):
        response = self.client.messages.create(model=self.model_id, max_tokens=2048,
            temperature=temperature, messages=[{"role": "user", "content": prompt}])
        self.served_models.add(response.model)
        text = "\n".join(block.text for block in response.content if block.type == "text")
        if not text.strip() or response.stop_reason == "max_tokens":
            raise RuntimeError(f"Incomplete model response ({response.stop_reason})")
        return LLMResult(text, response.usage.input_tokens, response.usage.output_tokens)
