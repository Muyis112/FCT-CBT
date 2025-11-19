import type { Question } from "@/lib/db";
import { generalKnowledgeCurrentAffairsGL15 } from "./general_knowledge_current_affairs_gl_15";

// GL 16 dataset: clones all GL 15 questions, adjusting grade level to 16
export const generalKnowledgeCurrentAffairsGL16: Question[] = generalKnowledgeCurrentAffairsGL15.map((q) => ({
  ...q,
  glMin: 16,
  glMax: 16,
}));
