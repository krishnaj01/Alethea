from huggingface_hub import InferenceClient
from app.core.config import settings

huggingface_client = InferenceClient(
    provider="hf-inference",
    api_key=settings.HF_TOKEN,
)

# result = huggingface_client.feature_extraction(
#     "Today is a sunny day and I will get some ice cream.",
#     model="ibm-granite/granite-embedding-97m-multilingual-r2",
# )

# print(result)