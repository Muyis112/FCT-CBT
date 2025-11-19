import type { Question } from "@/lib/db";
import { generalKnowledgeCurrentAffairsGL13 } from "./general_knowledge_current_affairs_gl_13";

// GL 14 dataset: clones all GL 13 questions, adjusting grade level to 14
export const generalKnowledgeCurrentAffairsGL14: Question[] = generalKnowledgeCurrentAffairsGL13.map((q) => ({
  ...q,
  glMin: 14,
  glMax: 14,
}));
