import os
from dotenv import load_dotenv
from langchain_groq import ChatGroq

load_dotenv()

try:
    print("Testing Groq API Key...")
    llm = ChatGroq(model="llama3-8b-8192", max_retries=1)
    response = llm.invoke("Say the word 'success' if you can hear me.")
    print("LLM RESPONSE:", response.content)
    print("API KEY TEST PASSED!")
except Exception as e:
    print("API KEY TEST FAILED!")
    print(str(e))
