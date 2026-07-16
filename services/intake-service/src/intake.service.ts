import { createGroq } from '@ai-sdk/groq';
import { generateText } from 'ai';
import { Priority, Logger } from 'shared-common';

const GROQ_API_KEY = process.env.GROQ_API_KEY;
const logger = new Logger('intake');

if (!GROQ_API_KEY) {
  logger.warn('GROQ_API_KEY is missing. Reviews will fail immediately.');
} else {
  logger.info('Groq API Integration active.');
}

const groq = createGroq({ apiKey: GROQ_API_KEY || 'missing' });

interface ReviewResult {
  findings: string;
  score: string | null;
}

async function getAiResponse(prompt: string): Promise<string> {
  const { text } = await generateText({
    model: groq('llama-3.3-70b-versatile'),
    prompt: prompt,
  });
  return text || '';
}

export async function runRealReviews(appointmentType: string, description: string, docs: any[]): Promise<Record<string, ReviewResult>> {
  const fileList = docs.map(d => `${d.fileName} (${d.fileType})`).join(', ') || 'No files attached';

  const summaryPrompt = `Produce a short, 1-2 sentence clinical summary of the patient's appointment request. Do not diagnose, just summarize what the patient is reporting. Original Description: "${description}".`;
  const summaryText = await getAiResponse(summaryPrompt);

  const completenessPrompt = `Verify if the appointment request has everything it needs. The patient requested a "${appointmentType}" appointment and wrote: "${description}". They attached these files: ${fileList}. Check if they mentioned any document or details (like referral, test report, ID, insurance card) in the description but did not attach it. Answer in JSON format ONLY: { "complete": boolean, "findings": "explanation string", "score": "complete" | "incomplete" }`;
  const completenessRaw = await getAiResponse(completenessPrompt);
  let completenessJson = { complete: docs.length > 0, findings: 'Documentation checked.', score: 'complete' };
  try {
    const jsonStr = completenessRaw.substring(completenessRaw.indexOf('{'), completenessRaw.lastIndexOf('}') + 1);
    completenessJson = JSON.parse(jsonStr);
  } catch (err) {
    logger.warn('Failed parsing completeness JSON:', completenessRaw);
  }

  const priorityPrompt = `Analyze the description for this appointment request: "${description}". Suggest how soon this request should ideally be looked at by a coordinator. Choose from: 'routine' (general checkups, follow-ups, non-urgent issues), 'soon' (persistent symptoms, needs attention in next few days), or 'urgent' (severe symptoms, immediate attention needed). Remember, this is a scheduling suggestion, not a diagnosis. Return JSON format ONLY: { "priority": "routine" | "soon" | "urgent", "findings": "explanation string" }`;
  const priorityRaw = await getAiResponse(priorityPrompt);
  let priorityJson = { priority: Priority.ROUTINE, findings: 'Routine request.' };
  try {
    const jsonStr = priorityRaw.substring(priorityRaw.indexOf('{'), priorityRaw.lastIndexOf('}') + 1);
    priorityJson = JSON.parse(jsonStr);
  } catch (err) {
    logger.warn('Failed parsing priority JSON:', priorityRaw);
  }

  const consistencyPrompt = `Check for consistency between the selected appointment type ("${appointmentType}") and the patient's description: "${description}" and their attachments: ${fileList}. Identify if there are any contradictions (e.g. they selected 'dental' but described a knee injury). Return JSON format ONLY: { "consistent": boolean, "findings": "explanation string", "score": "consistent" | "inconsistent" }`;
  const consistencyRaw = await getAiResponse(consistencyPrompt);
  let consistencyJson = { consistent: true, findings: 'Consistent request.', score: 'consistent' };
  try {
    const jsonStr = consistencyRaw.substring(consistencyRaw.indexOf('{'), consistencyRaw.lastIndexOf('}') + 1);
    consistencyJson = JSON.parse(jsonStr);
  } catch (err) {
    logger.warn('Failed parsing consistency JSON:', consistencyRaw);
  }

  return {
    summary: { findings: summaryText.trim(), score: null },
    completeness: { findings: completenessJson.findings, score: completenessJson.score },
    priority: { findings: priorityJson.findings, score: priorityJson.priority },
    consistency: { findings: consistencyJson.findings, score: consistencyJson.score }
  };
}
