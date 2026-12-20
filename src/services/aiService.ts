import axios from 'axios';
import { apiUrl } from '../utils/apiBase';

// Skill recommended: gemini-3-flash-preview for basic, gemini-3.1-pro-preview for complex
export let currentModel = "gemini-3-flash-preview";
export let isWebSearchEnabled = false;

export function updateAIModel(newModel: string) {
  if (newModel && newModel.trim()) {
    currentModel = newModel;
    console.log(`AI Service model updated to: ${currentModel}`);
  }
}

export function toggleWebSearch(enabled: boolean) {
  isWebSearchEnabled = enabled;
}

// Type definitions matching @google/genai for schema support
export enum Type {
  STRING = "string",
  NUMBER = "number",
  INTEGER = "integer",
  BOOLEAN = "boolean",
  OBJECT = "object",
  ARRAY = "array"
}

function parseJsonSafely<T = any>(raw: string): T {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate) as T;
  } catch {
    const firstObj = candidate.indexOf('{');
    const lastObj = candidate.lastIndexOf('}');
    const firstArr = candidate.indexOf('[');
    const lastArr = candidate.lastIndexOf(']');
    if (firstArr !== -1 && (firstObj === -1 || firstArr < firstObj) && lastArr > firstArr) {
      return JSON.parse(candidate.slice(firstArr, lastArr + 1)) as T;
    }
    if (firstObj !== -1 && lastObj > firstObj) {
      return JSON.parse(candidate.slice(firstObj, lastObj + 1)) as T;
    }
    throw new Error("AI returned invalid JSON format. Please try again.");
  }
}

async function callAI(params: { model: string; contents: string | any; config?: any }): Promise<{ text: string }> {
  try {
    const cleanConfig: Record<string, any> = { ...(params.config || {}) };
    if (isWebSearchEnabled) {
      cleanConfig.tools = [{ googleSearch: {} }];
      cleanConfig.toolConfig = { includeServerSideToolInvocations: true };
    }
    
    // Call server-side backend/serverless proxy (never exposes secret keys to the browser)
    const response = await axios.post(apiUrl('/api/ai/generate'), {
      model: params.model || currentModel,
      contents: typeof params.contents === 'string' ? [{ parts: [{ text: params.contents }] }] : params.contents,
      config: cleanConfig
    });

    if (!response.data || !response.data.text) {
      throw new Error("AI returned empty response or invalid format");
    }

    return { text: response.data.text };
  } catch (e: any) {
    console.error('AI Service Error:', e);
    const errorString = e.response?.data?.error || e.message || String(e);
    
    if (errorString.includes('RESOURCE_EXHAUSTED') || errorString.includes('429')) {
      throw new Error("Skolafy AI is temporarily at capacity (Quota Exceeded). Please try again in 5-10 minutes.");
    }
    
    if (errorString.includes('API key restricted') || errorString.includes('API_KEY_INVALID') || errorString.includes('400')) {
       throw new Error(`Skolafy AI Configuration Error: The API key is invalid or restricted. Please verify your GEMINI_API_KEY, GEMMA_API_KEY, or OPENROUTER_API_KEY in Settings > Secrets.`);
    }

    throw new Error(`AI Error: ${errorString}`);
  }
}

export interface GeneratedQuizQuestion {
  question: string;
  options: string[];
  correctAnswerIndex: number;
  explanation: string;
}

export interface GeneratedQuiz {
  title: string;
  questions: GeneratedQuizQuestion[];
}

export async function generateQuizFromAI(courseTitle: string, lessons: string[]): Promise<GeneratedQuiz> {
  try {
    const prompt = `Generate an academically rigorous quiz for a university-level course titled "${courseTitle}". 
    The quiz should be based on the following complex topics: ${lessons.join(", ")}.
    The questions should test deep understanding, critical thinking, and application of concepts, not just rote memorization.
    The quiz MUST contain exactly 3 questions.
    Each question MUST have exactly 4 plausible options (distractors should be challenging).
    The correctAnswerIndex MUST be between 0 and 3.
    Include a detailed pedagogical explanation for WHY the correct answer is right and why the others are distractors.`;

    const response = await callAI({
      model: currentModel,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  options: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING }
                  },
                  correctAnswerIndex: { type: Type.INTEGER },
                  explanation: { type: Type.STRING }
                },
                required: ["question", "options", "correctAnswerIndex", "explanation"]
              }
            }
          },
          required: ["title", "questions"]
        }
      }
    });

    if (!response.text) {
      throw new Error("AI returned empty response");
    }

    return parseJsonSafely<GeneratedQuiz>(response.text);
  } catch (error: any) {
    console.error("Error in generateQuizFromAI:", error);
    throw error;
  }
}

export async function generateLearningPath(
  studentName: string, 
  courseTitle: string, 
  questions: string[], 
  lessonsCompleted: string[],
  isPremium: boolean
): Promise<string> {
  try {
    const prompt = `Generate a sophisticated, university-level personalized learning path for student "${studentName}" in the course "${courseTitle}". 
    The student has completed: ${lessonsCompleted.join(", ") || "None yet"}.
    The student has asked these technical/academic questions: ${questions.join(", ") || "No questions asked yet"}.
    Focus on high-level mastery, interdisciplinary connections, and logical academic progression. Return as markdown.
    Include specific, detailed recommendations for advanced study based on their technical gaps.
    ${isPremium ? "Since the student is a premium member, provide an extremely detailed, scholarly learning strategy including citations of key theories, advanced reading lists, and a rigorous research-oriented study plan." : "Provide a structured, academically sound learning path with clear goals."}`;
    
    const response = await callAI({
      model: currentModel,
      contents: prompt
    });
    
    if (!response.text) {
      throw new Error("AI returned empty response");
    }
    
    return response.text;
  } catch (error: any) {
    console.error("Error in generateLearningPath:", error);
    throw error;
  }
}

export interface GeneratedCourse {
  title: string;
  description: string;
  category: string;
  lessons: { title: string; content: string }[];
}

export interface GeneratedExamQuestion {
  question: string;
  options: string[];
  correctAnswerIndex: number;
  explanation: string;
}

export async function generateCourseFromAI(category: string): Promise<GeneratedCourse> {
  try {
    const prompt = `Generate a high-quality, comprehensive university-level introductory course curriculum for the category "${category}". 
    
    The course MUST include:
    1. A professional, academic title.
    2. A detailed, scholarly description of the course objectives and learning outcomes.
    3. Exactly 6 detailed lessons. Each lesson must have a title and COMPREHENSIVE, high-level educational content in markdown format (minimum 500 words per lesson). 
    
    CRITICAL: Do not return an empty lessons array. Every lesson must be filled with rich, technical information suitable for higher education. 
    Focus on global academic standards and specific local context where applicable for this category.
    Include conceptual frameworks and practical applications.
    Return the response as a strict JSON object matching the requested schema.`;

    const response = await callAI({
      model: currentModel,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            category: { type: Type.STRING },
            lessons: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  content: { type: Type.STRING }
                },
                required: ["title", "content"]
              }
            }
          },
          required: ["title", "description", "category", "lessons"]
        }
      }
    });

    if (!response.text) throw new Error("AI returned empty response");
    return parseJsonSafely<GeneratedCourse>(response.text);
  } catch (error: any) {
    console.error("Error in generateCourseFromAI:", error);
    throw error;
  }
}

export async function generateLessonsForExistingCourse(courseTitle: string, category: string, count: number = 6): Promise<{ title: string; content: string }[]> {
  try {
    const prompt = `Construct a ${count}-lesson intensive roadmap for the course "${courseTitle}" in the category "${category}". 
    
    Each lesson MUST be comprehensive, technical, and detailed, aimed at higher institution students. 
    Requirement: Return exactly ${count} lessons, each with an academic title and deep, substantive markdown content (minimum 500 words per lesson). 
    
    CRITICAL: Lessons must not be empty. Use academic language, conceptual models, and hands-on exercises. 
    Return as a strict JSON array of objects with "title" and "content" properties. Return nothing but the JSON array.`;

    const response = await callAI({
      model: currentModel,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              content: { type: Type.STRING }
            },
            required: ["title", "content"]
          }
        }
      }
    });

    if (!response.text) throw new Error("AI returned empty lessons response due to rate limits.");
    return parseJsonSafely<{ title: string; content: string }[]>(response.text);
  } catch (error: any) {
    console.error("Error in generateLessonsForExistingCourse:", error);
    throw error;
  }
}

export async function getLessonFeedback(lessonTitle: string, question: string, isPremium: boolean): Promise<string> {
  try {
    const prompt = `The student is asking about "${lessonTitle}" in a university context. Question: "${question}". Provide an academically rigorous, detailed pedagogical hint or clarification. Use technical terminology appropriate for higher education. ${isPremium ? "As a premium user, provide a comprehensive scholarly explanation including theoretical underpinnings." : "Provide a structured academic hint."}`;
    const response = await callAI({
      model: currentModel,
      contents: prompt
    });
    
    if (!response.text) {
      throw new Error("AI returned empty response");
    }
    
    return response.text;
  } catch (error: any) {
    console.error("Error in getLessonFeedback:", error);
    throw error;
  }
}

export async function generateExamPrep(
  examType: string,
  subject: string,
  availableSubjects?: string[]
): Promise<GeneratedExamQuestion[]> {
  try {
    const cleanSubject = (subject || '').trim();
    const isMixed = !cleanSubject || cleanSubject.toLowerCase() === 'mixed subjects' || cleanSubject.toLowerCase() === 'mixed';
    const mixList = (availableSubjects && availableSubjects.length > 0
      ? availableSubjects.filter(s => s.toLowerCase() !== 'mixed subjects' && s.toLowerCase() !== 'mixed')
      : ['English Language', 'Mathematics', 'Biology', 'Chemistry', 'Physics']
    ).join(', ');

    const subjectRule = isMixed
      ? `MIXED SUBJECTS MODE: Deliberately mix the 20 questions evenly across these subjects: ${mixList}. Prefix EVERY question text with the subject name in brackets, e.g. "[Biology] ..." or "[Mathematics] ...".`
      : `STRICT SINGLE-SUBJECT MODE: ALL 20 questions MUST be strictly about "${cleanSubject}" ONLY. Do NOT include questions from any other subject.`;

    const prompt = `Generate exactly 20 challenging multiple-choice questions for the "${examType}" exam (${isMixed ? 'Mixed Subjects' : cleanSubject}).

    SUBJECT REQUIREMENT:
    ${subjectRule}
    
    CRITICAL REQUIREMENTS:
    1. The questions MUST be professionally crafted and academically rigorous.
    2. For standard entrance/leaving exams like JAMB or WAEC, use actual past question styles and syllabus trends.
    3. For Professional and University exams (like MBBS/MBCH, Law School, ICAN, Engineering Board), ensure the questions test high-level clinical, legal, or technical competence.
    4. Each question MUST have exactly 4 options.
    5. Provide a detailed, pedagogical explanation for WHY the correct answer is right and why others are wrong (distractor analysis).
    6. Return the response as a strict JSON object with a "questions" field containing the array of questions.`;

    const response = await callAI({
      model: currentModel,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  options: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING }
                  },
                  correctAnswerIndex: { type: Type.INTEGER },
                  explanation: { type: Type.STRING }
                },
                required: ["question", "options", "correctAnswerIndex", "explanation"]
              }
            }
          },
          required: ["questions"]
        }
      }
    });

    if (!response.text) throw new Error("AI returned empty response");
    const parsed = parseJsonSafely<{ questions: GeneratedExamQuestion[] }>(response.text);
    if (!parsed || !Array.isArray(parsed.questions) || parsed.questions.length === 0) {
      throw new Error("AI did not return valid exam questions. Please try again.");
    }
    return parsed.questions.map((q) => ({
      ...q,
      options: Array.isArray(q.options) ? q.options.slice(0, 4) : [],
      correctAnswerIndex: typeof q.correctAnswerIndex === 'number' && q.correctAnswerIndex >= 0 && q.correctAnswerIndex < 4 ? q.correctAnswerIndex : 0
    })) as GeneratedExamQuestion[];
  } catch (error: any) {
    console.error("Error in generateExamPrep:", error);
    throw error; // Throw the clean error from callAI directly
  }
}

export async function summarizeLesson(lessonTitle: string, lessonContent: string): Promise<string> {
  try {
    const prompt = `Please provide a comprehensive, academically rigorous scholarly summary of the following university-level lesson titled "${lessonTitle}". 
    The summary should go into detail about the core theoretical concepts, major takeaways, and technical nuances.
    Use nested lists and bold terms for emphasis. Use academic language.
    Lesson Content: ${lessonContent}`;

    const response = await callAI({
      model: currentModel,
      contents: prompt
    });

    if (!response.text) throw new Error("AI returned empty response");
    return response.text;
  } catch (error: any) {
    console.error("Error in summarizeLesson:", error);
    throw error;
  }
}

// Helper for Study Buddy in App.tsx
export async function getAIResponse(contents: string, systemInstruction?: string): Promise<string> {
  const academicInstruction = `You are a highly sophisticated Academic Study Buddy for university-level students. 
  Your responses must be comprehensive, academically rigorous, and structurally organized. 
  Use technical terminology, provide theoretical context, and encourage critical thinking. 
  Always aim for depth and precision. ${systemInstruction || ""}`;

  const response = await callAI({
    model: currentModel,
    contents,
    config: { systemInstruction: academicInstruction }
  });
  return response.text;
}

export async function generateQuizFromLessonContent(lessonTitle: string, lessonContent: string): Promise<GeneratedQuiz> {
  try {
    const prompt = `Generate an academically rigorous quiz based directly on the following university-level lesson content.
    Lesson Title: "${lessonTitle}"
    Lesson Content:
    ${lessonContent}
    
    The quiz MUST contain exactly 3 challenging multiple-choice questions that test deep understanding and application of the concepts presented in the lesson notes.
    Each question MUST have exactly 4 plausible options.
    The correctAnswerIndex MUST be an integer between 0 and 3.
    Provide a detailed, helpful explanation for WHY the correct option is right and the others are distractors.
    
    The response MUST be a strict JSON object with a "title" containing a descriptive title and a "questions" field containing the array of questions.`;

    const response = await callAI({
      model: currentModel,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  options: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING }
                  },
                  correctAnswerIndex: { type: Type.INTEGER },
                  explanation: { type: Type.STRING }
                },
                required: ["question", "options", "correctAnswerIndex", "explanation"]
              }
            }
          },
          required: ["title", "questions"]
        }
      }
    });

    if (!response.text) {
      throw new Error("AI returned empty response");
    }

    return parseJsonSafely<GeneratedQuiz>(response.text);
  } catch (error: any) {
    console.error("Error in generateQuizFromLessonContent:", error);
    throw error;
  }
}

export async function generatePersonalizedQuizFeedback(
  quizTitle: string,
  score: number,
  totalQuestions: number,
  studentName: string,
  analysisData: { question: string; options: string[]; answeredCorrectly: boolean; selectedOption: string; correctOption: string }[]
): Promise<{ text: string }> {
  try {
    const tableDataString = analysisData.map((d, index) => {
      return `[Question ${index + 1}]: "${d.question}"
- Student selected Option: "${d.selectedOption}"
- Status: ${d.answeredCorrectly ? "CORRECT" : "INCORRECT"}
- Correct Option: "${d.correctOption}"`;
    }).join('\n\n');

    const prompt = `Provide an immediate, academically rigorous, and supportive personalized feedback assessment for a university student who just completed a quiz.
    Student Name: ${studentName}
    Quiz Title: "${quizTitle}"
    Score: ${score} out of ${totalQuestions}
    
    Student's Performance Breakdown:
    ${tableDataString}
    
    Please write an engaging academic response with the following sections in clean Markdown format:
    1. **Overall Performance Analysis**: Synthesize their score showing where they excel and what major strengths they demonstrated.
    2. **Concept & Topic Gaps Identified**: Point out exact terms, subconcepts, or critical areas where the student failed or made weak distractor selections.
    3. **Targeted Review Suggestions**: Provide actionable, hands-on, highly specific studying suggestions to review this specific lesson/course material. Suggest learning practices matching their mistakes.
    4. **Scholarly encouragement**: A motivational closing matching their performance level.`;

    const response = await callAI({
      model: currentModel,
      contents: prompt
    });

    if (!response.text) {
      throw new Error("AI returned empty response");
    }

    return { text: response.text };
  } catch (error: any) {
    console.error("Error in generatePersonalizedQuizFeedback:", error);
    throw error;
  }
}

export interface CustomCourseRequirements {
  category: string;
  topic: string;
  subtopics: string;
  referenceLinks: string;
  customDirectives: string;
}

export async function generateCustomCourseFromAI(reqs: CustomCourseRequirements): Promise<GeneratedCourse> {
  try {
    const prompt = `Generate an elite, high-quality, comprehensive academic course curriculum based on the following specific requirements:
    
    Category/Field: ${reqs.category}
    Primary Topic Name: ${reqs.topic}
    Sub-Topics to Cover: ${reqs.subtopics || "Dynamic Academic coverage relevant to the main topic"}
    Information Reference Sources & Links (Draw concepts, frameworks, and pedagogical content from these URLs or titles):
    ${reqs.referenceLinks || "Authoritative peer-reviewed publications and global lecture syllabus materials"}
    
    Custom Directives / Guidance:
    ${reqs.customDirectives || "Focus on academic rigor, concrete equations, or detailed clinical case study examples."}
    
    The course MUST include:
    1. A professional, descriptive academic title.
    2. A detailed, scholarly description of the course, its scope, and learning outcomes.
    3. Exactly 6 fully developed lessons. Each lesson must have a distinct, structured title and COMPREHENSIVE, premium academic text in markdown format (minimum 500-800 words per lesson). 
    
    CRITICAL RESTRICTION: Do not return an empty lessons array. Write actual, highly informative, ready-to-learn material including LaTeX equations (if scientific), core lists, and structured explanations.
    Return the response as a strict JSON object matching the requested schema.`;

    const response = await callAI({
      model: currentModel,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            category: { type: Type.STRING },
            lessons: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  content: { type: Type.STRING }
                },
                required: ["title", "content"]
              }
            }
          },
          required: ["title", "description", "category", "lessons"]
        }
      }
    });

    if (!response.text) throw new Error("AI returned empty custom course response.");
    return parseJsonSafely<GeneratedCourse>(response.text);
  } catch (error: any) {
    console.error("Error in generateCustomCourseFromAI:", error);
    throw error;
  }
}

