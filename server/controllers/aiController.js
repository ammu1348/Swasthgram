
const Groq = require("groq-sdk");
const crypto = require("crypto");

const Doctor = require("../models/Doctor");
const ChatHistory = require("../models/ChatHistory");

// Groq AI client
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

// Save chat in MongoDB
const saveChat = async (
  userId,
  conversationId,
  message,
  response,
  title
) => {
  return ChatHistory.create({
    user: userId,
    conversationId,
    title,
    message,
    response,
  });
};

// Specialist detection
const specialistMap = {
  // General Physician
  fever: "General Physician",
  bukhar: "General Physician",
  cold: "General Physician",
  cough: "General Physician",
  khansi: "General Physician",
  zukam: "General Physician",
  headache: "General Physician",
  "body pain": "General Physician",
  weakness: "General Physician",

  // Dermatologist
  skin: "Dermatologist",
  allergy: "Dermatologist",
  itching: "Dermatologist",
  khujli: "Dermatologist",
  rash: "Dermatologist",
  pimples: "Dermatologist",
  acne: "Dermatologist",

  // Cardiologist
  heart: "Cardiologist",
  "heart problem": "Cardiologist",

  // Orthopedic
  bone: "Orthopedic",
  fracture: "Orthopedic",
  "joint pain": "Orthopedic",
  haddi: "Orthopedic",

  // Ophthalmologist
  eye: "Ophthalmologist",
  aankh: "Ophthalmologist",

  // Gastroenterologist
  stomach: "Gastroenterologist",
  gas: "Gastroenterologist",
  acidity: "Gastroenterologist",
  pet: "Gastroenterologist",
};

// Main AI Controller
const askAI = async (req, res) => {
  try {
    const { message, conversationId } = req.body;
    const userId = req.user.id;

    // Validate message
    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid message.",
      });
    }

    if (message.length > 5000) {
      return res.status(400).json({
        success: false,
        message: "Message is too long. Maximum 5000 characters allowed.",
      });
    }

    const userMessage = message.trim();
    const lowerMessage = userMessage.toLowerCase();

    // Create or continue conversation
    const currentConversationId =
      conversationId || crypto.randomUUID();

    // Fetch previous messages belonging to this user
    const previousChats = await ChatHistory.find({
      user: userId,
      conversationId: currentConversationId,
    })
      .sort({ createdAt: -1 })
      .limit(10);

    const conversationExists = previousChats.length > 0;

    const title = conversationExists
      ? previousChats[0].title
      : userMessage.slice(0, 60);

    // Chronological order
    previousChats.reverse();

    // Emergency detection
    const emergencySymptoms = [
      "chest pain",
      "difficulty breathing",
      "breathing problem",
      "shortness of breath",
      "heart attack",
      "stroke",
      "unconscious",
      "severe bleeding",
      "paralysis",
      "overdose",
      "saans nahi aa rahi",
      "seene mein dard",
      "behosh",
      "bahut khoon",
      "saans lene mein dikkat",
    ];

    const isEmergency = emergencySymptoms.some((symptom) =>
      lowerMessage.includes(symptom)
    );

    // Emergency response
    if (isEmergency) {
      const emergencyReply = `
🚨 Emergency Warning

Your symptoms may require immediate medical attention.

Please:
• Call emergency services immediately (112 in India).
• Visit the nearest emergency department.
• Do not drive yourself if you feel unwell.
• Do not delay medical help.

A qualified medical professional should evaluate you immediately.
`;

      await saveChat(
        userId,
        currentConversationId,
        userMessage,
        emergencyReply,
        title
      );

      return res.status(200).json({
        success: true,
        emergency: true,
        doctorRecommendation: false,
        conversationId: currentConversationId,
        reply: emergencyReply,
        doctors: [],
      });
    }

    // Identify specialist
    let recommendedSpecialist = null;

    for (const keyword of Object.keys(specialistMap)) {
      if (lowerMessage.includes(keyword)) {
        recommendedSpecialist = specialistMap[keyword];
        break;
      }
    }

    // Prepare conversation context
    const messages = [
      {
        role: "system",
        content: `
You are SwasthGram AI Health Assistant.

Your role is to provide safe, general health guidance.

Rules:
- Give useful and relevant health information.
- Never claim to provide a final medical diagnosis.
- Never prescribe medicines or dosages.
- Recommend qualified medical consultation when required.
- For emergencies, advise immediate medical help.
- Keep answers clear, helpful and understandable.
- Support English, Hindi and Hinglish.
- Follow the language used by the user.
- If the user asks about fever, explain general care,
  hydration, rest and warning signs.
- Do not invent medical facts or doctor availability.
- Remember and use previous conversation context.
- If a question is about another person, answer
  respectfully without assuming their age or condition.
`,
      },

      ...previousChats.flatMap((chat) => [
        {
          role: "user",
          content: chat.message,
        },
        {
          role: "assistant",
          content: chat.response,
        },
      ]),

      {
        role: "user",
        content: userMessage,
      },
    ];

    // Generate AI response FIRST
    const completion = await groq.chat.completions.create({
      model: "openai/gpt-oss-20b",
      messages,
      temperature: 0.7,
      max_tokens: 600,
    });

    const aiReply =
      completion.choices[0]?.message?.content ||
      "Sorry, I could not generate a response.";

    // Fetch doctors AFTER AI response
    let doctors = [];

    if (recommendedSpecialist) {
      doctors = await Doctor.find({
        specialization: {
          $regex: `^${recommendedSpecialist}$`,
          $options: "i",
        },
        status: "Available",
      }).limit(5);
    }

    // Build final response
    let finalReply = aiReply;

    if (recommendedSpecialist) {
      finalReply += `\n\n👨‍⚕️ Recommended Specialist: ${recommendedSpecialist}`;

      if (doctors.length > 0) {
        finalReply += `\n\nI found ${doctors.length} available doctors for your concern. You can check their profiles below.`;
      } else {
        finalReply += "\n\nCurrently, no doctors with this specialization are listed as available in SwasthGram. Please consult a qualified doctor.";
      }
    }

    // Save complete conversation
    await saveChat(
      userId,
      currentConversationId,
      userMessage,
      finalReply,
      title
    );

    // Return response
    return res.status(200).json({
      success: true,
      emergency: false,
      doctorRecommendation: Boolean(recommendedSpecialist),
      specialist: recommendedSpecialist,
      doctors,
      conversationId: currentConversationId,
      reply: finalReply,
    });

  } catch (error) {
    console.error("GROQ ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "AI service is temporarily unavailable.",
    });
  }
};

module.exports = {
  askAI,
};
