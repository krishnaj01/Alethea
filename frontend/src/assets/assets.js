// ─── Alethea Brand Assets ────────────────────────────────────────────
// Single source of truth for all frontend copy, images, and brand tokens.

export const assets = {
  brand: {
    name: "Alethea",
    tagline: "Enterprise AI",
    logo: "/logo.png",
    description: "The intelligent document platform for modern enterprises.",
  },

  landing: {
    // Hero
    heroTagline: "AI-Powered Document Intelligence",
    heroTitle: "Unlock the knowledge hidden inside your documents",
    heroSubtitle:
      "Alethea lets your teams upload, search, and chat with enterprise PDFs — and get precise, cited answers in seconds, not hours.",
    ctaPrimary: "Start for Free",
    ctaSecondary: "See How It Works",

    // Trusted by / social proof
    stats: [
      { value: "10×", label: "Faster Answers" },
      { value: "99.4%", label: "Citation Accuracy" },
      { value: "50k+", label: "Documents Processed" },
    ],

    // How it works
    howItWorksTitle: "How Alethea Works",
    howItWorksSubtitle:
      "Three simple steps to transform your document workflow.",
    steps: [
      {
        step: "01",
        title: "Upload Your PDFs",
        description:
          "Drag and drop your enterprise documents. Alethea ingests, chunks, and indexes them using state-of-the-art embeddings.",
        icon: "upload",
      },
      {
        step: "02",
        title: "Ask Anything",
        description:
          "Type a natural-language question. Our retrieval engine finds the most relevant passages across all your documents instantly.",
        icon: "search",
      },
      {
        step: "03",
        title: "Get Cited Answers",
        description:
          "Receive clear, accurate answers with page-level citations. Click any reference to jump directly to the source PDF.",
        icon: "citation",
      },
    ],

    // Features
    featuresTitle: "Built for the Enterprise",
    featuresSubtitle:
      "Everything you need to make your organizational knowledge actionable.",
    features: [
      {
        title: "Semantic Search",
        description:
          "Go beyond keyword matching. Our AI understands context, synonyms, and intent to surface the right information.",
        icon: "search",
      },
      {
        title: "Page-Level Citations",
        description:
          "Every answer comes with traceable references. Click to view the exact page and passage in the source PDF.",
        icon: "citation",
      },
      {
        title: "Conversational Context",
        description:
          "Ask follow-up questions naturally. Alethea remembers your conversation and refines answers accordingly.",
        icon: "chat",
      },
      {
        title: "Enterprise-Grade Security",
        description:
          "Your data stays yours. All documents are encrypted at rest and in transit with SOC 2 compliant infrastructure.",
        icon: "shield",
      },
      {
        title: "Lightning Fast",
        description:
          "Get answers in under 2 seconds. Our optimized pipeline ensures you never wait for critical information.",
        icon: "bolt",
      },
      {
        title: "Multi-Document Reasoning",
        description:
          "Ask questions that span multiple PDFs. Alethea synthesizes information from across your entire knowledge base.",
        icon: "documents",
      },
    ],

    // Final CTA
    ctaTitle: "Ready to transform how your team works with documents?",
    ctaSubtitle:
      "Join thousands of enterprises that trust Alethea to unlock their organizational knowledge.",
    ctaButton: "Get Started — It's Free",
  },

  chat: {
    placeholderText: "Ask a question about your documents…",
    placeholderEmpty: "Upload a PDF to get started…",
    uploadText: "Upload PDF",
    noChatsText: "No conversations yet",
    newChatText: "New Chat",
    emptyStateTitle: "Start a Conversation",
    emptyStateDescription:
      "Upload a PDF and ask questions to get precise, cited answers.",
  },

  login: {
    title: "Welcome back",
    subtitle:
      "Sign in to access your documents and continue your conversations.",
  },
};
