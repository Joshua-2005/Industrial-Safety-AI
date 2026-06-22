"""
AI Safety Assistant — LangChain + FAISS RAG with Gemini fallback.
"""
import os
import json
from typing import List, Tuple, Optional
from pathlib import Path

from app.core.config import settings

# Lazy imports to avoid startup crash if packages aren't installed yet
_rag_chain = None
_vectorstore = None
_has_documents = False


def _get_gemini_llm():
    try:
        from langchain_google_genai import ChatGoogleGenerativeAI
        if not settings.GEMINI_API_KEY or settings.GEMINI_API_KEY == "your_gemini_api_key_here":
            return None
        return ChatGoogleGenerativeAI(
            model="gemini-1.5-flash",
            google_api_key=settings.GEMINI_API_KEY,
            temperature=0.3,
        )
    except Exception:
        return None


def index_pdf(file_path: str) -> Tuple[bool, str]:
    """Index a PDF file into FAISS vector store."""
    global _vectorstore, _has_documents

    try:
        from langchain_community.document_loaders import PyPDFLoader
        from langchain.text_splitter import RecursiveCharacterTextSplitter
        from langchain_community.vectorstores import FAISS
        from langchain_community.embeddings import FakeEmbeddings
        from langchain_google_genai import GoogleGenerativeAIEmbeddings

        loader = PyPDFLoader(file_path)
        documents = loader.load()

        splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200)
        chunks = splitter.split_documents(documents)

        # Use Google embeddings if API key available, else fallback to fake embeddings
        if settings.GEMINI_API_KEY and settings.GEMINI_API_KEY != "your_gemini_api_key_here":
            try:
                embeddings = GoogleGenerativeAIEmbeddings(
                    model="models/embedding-001",
                    google_api_key=settings.GEMINI_API_KEY,
                )
            except Exception:
                embeddings = FakeEmbeddings(size=768)
        else:
            embeddings = FakeEmbeddings(size=768)

        if _vectorstore is None:
            _vectorstore = FAISS.from_documents(chunks, embeddings)
        else:
            new_store = FAISS.from_documents(chunks, embeddings)
            _vectorstore.merge_from(new_store)

        _has_documents = True
        return True, f"Indexed {len(chunks)} chunks from {Path(file_path).name}"
    except Exception as e:
        return False, str(e)


def chat(
    message: str,
    session_id: str = "default",
    history: Optional[List[dict]] = None,
) -> Tuple[str, List[str]]:
    """Process a chat message and return (response, citations)."""
    global _vectorstore, _has_documents

    citations: List[str] = []

    # Build context from retrieved documents
    context_text = ""
    if _has_documents and _vectorstore is not None:
        try:
            docs = _vectorstore.similarity_search(message, k=4)
            context_parts = []
            for i, doc in enumerate(docs):
                source = doc.metadata.get("source", "Safety Manual")
                page = doc.metadata.get("page", "")
                page_ref = f" (p.{page})" if page else ""
                context_parts.append(f"[{i+1}] {doc.page_content}")
                citations.append(f"{Path(source).name}{page_ref}")
            context_text = "\n\n".join(context_parts)
        except Exception:
            pass

    llm = _get_gemini_llm()

    if llm is None:
        # Fallback intelligent response without LLM
        return _fallback_response(message, context_text), citations

    try:
        system_prompt = (
            "You are an expert Industrial Safety AI Assistant for a manufacturing facility. "
            "You help workers, safety officers, and managers with safety procedures, risk assessments, "
            "incident analysis, and regulatory compliance. Always prioritize worker safety. "
            "Be concise, practical, and cite relevant safety standards (OSHA, ISO 45001) when applicable."
        )
        if context_text:
            full_prompt = (
                f"{system_prompt}\n\n"
                f"Reference documents:\n{context_text}\n\n"
                f"User question: {message}\n\n"
                "Provide a comprehensive safety-focused answer. If citing from documents, reference the section numbers."
            )
        else:
            full_prompt = f"{system_prompt}\n\nUser question: {message}"

        from langchain_core.messages import HumanMessage
        response = llm.invoke([HumanMessage(content=full_prompt)])
        return response.content, citations
    except Exception as e:
        return _fallback_response(message, context_text), citations


def _fallback_response(message: str, context: str) -> str:
    """Rule-based fallback when Gemini API is unavailable."""
    msg_lower = message.lower()

    if context:
        return (
            f"Based on the uploaded safety documentation:\n\n"
            f"{context[:800]}...\n\n"
            "Please review the full document for complete guidance. "
            "For emergencies, contact your safety supervisor immediately."
        )

    # Keyword-based responses
    if any(k in msg_lower for k in ["fire", "flame", "burn"]):
        return (
            "🔥 **Fire Emergency Protocol:**\n"
            "1. Activate the nearest fire alarm pull station\n"
            "2. Call emergency services (911)\n"
            "3. Evacuate the area using the nearest exit\n"
            "4. Do not use elevators\n"
            "5. Assemble at the designated muster point\n"
            "6. Do not re-enter the building until cleared by fire department\n\n"
            "*Refer to OSHA 29 CFR 1910.38 for Emergency Action Plans.*"
        )
    elif any(k in msg_lower for k in ["gas", "leak", "chemical", "spill"]):
        return (
            "⚠️ **Gas/Chemical Leak Response:**\n"
            "1. Alert all personnel in the area immediately\n"
            "2. Evacuate upwind of the leak\n"
            "3. Do not operate electrical switches\n"
            "4. Call emergency response team\n"
            "5. Isolate the source if safe to do so\n"
            "6. Use appropriate PPE (SCBA if needed)\n\n"
            "*Reference: OSHA 29 CFR 1910.119 — Process Safety Management*"
        )
    elif any(k in msg_lower for k in ["ppe", "protective", "equipment", "gear"]):
        return (
            "🦺 **Personal Protective Equipment (PPE) Requirements:**\n"
            "- **Head**: Hard hat (ANSI Z89.1 Class E)\n"
            "- **Eyes**: Safety glasses or goggles (ANSI Z87.1)\n"
            "- **Hearing**: Ear protection when noise > 85 dB\n"
            "- **Respiratory**: Half-mask respirator for chemical areas\n"
            "- **Hands**: Chemical-resistant gloves in hazmat zones\n"
            "- **Feet**: Steel-toe boots (ASTM F2413)\n"
            "- **Body**: High-visibility vest in machinery areas\n\n"
            "*Standard: OSHA 29 CFR 1910.132*"
        )
    elif any(k in msg_lower for k in ["permit", "hot work", "confined"]):
        return (
            "📋 **Work Permit Requirements:**\n"
            "- All hot work requires a Hot Work Permit (fire watch for 30 min after)\n"
            "- Confined space entry requires Confined Space Entry Permit\n"
            "- Electrical work needs a Lockout/Tagout (LOTO) procedure\n"
            "- Permits must be signed by authorized supervisor\n"
            "- Expired permits must be renewed before work continues\n\n"
            "*Standard: OSHA 29 CFR 1910.146, 1910.147*"
        )
    elif any(k in msg_lower for k in ["risk", "hazard", "danger"]):
        return (
            "🎯 **Risk Assessment Framework:**\n"
            "1. **Identify**: List all potential hazards in the work area\n"
            "2. **Evaluate**: Assess likelihood × severity = Risk Score\n"
            "3. **Control**: Apply hierarchy of controls (Elimination → PPE)\n"
            "4. **Document**: Record findings in incident management system\n"
            "5. **Review**: Reassess after incidents or process changes\n\n"
            "**Risk Levels:**\n"
            "- 🟢 LOW (0-25): Normal operations\n"
            "- 🟡 MEDIUM (26-50): Enhanced monitoring\n"
            "- 🟠 HIGH (51-75): Supervisor alert required\n"
            "- 🔴 CRITICAL (76-100): Immediate evacuation\n\n"
            "*Reference: ISO 45001:2018 — OH&S Management Systems*"
        )
    else:
        return (
            "I'm your Industrial Safety AI Assistant. I can help you with:\n\n"
            "- 🔥 **Emergency response procedures** (fire, gas leaks, spills)\n"
            "- 🦺 **PPE requirements** for different work areas\n"
            "- 📋 **Permit-to-work systems** (hot work, confined space, LOTO)\n"
            "- ⚠️ **Risk assessments** and hazard identification\n"
            "- 📊 **Incident investigation** techniques\n"
            "- 🏭 **OSHA/ISO 45001 compliance** guidance\n\n"
            "You can also upload safety manuals (PDF) for document-specific answers.\n"
            "What would you like to know?"
        )
