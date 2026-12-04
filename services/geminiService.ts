import api from "./authService";
import { EditorialDocument } from "../types";

export type AIWorkflowMode = 'generative' | 'structural' | 'diagnostic';

export type RefineFieldType =
  | 'hook'
  | 'caption'
  | 'theme'
  | 'creativeDirection'
  | 'strategicIntent'
  | 'sceneSpeech'
  | 'headline'
  | 'observation'
  | 'story';

export interface StructureContentOptions {
  clientId?: string | null;
  avoidThemes?: string[];
  seasonalDates?: string[];
}

export const structureContent = async (
  rawText: string,
  referenceContext?: string,
  workflow: AIWorkflowMode = 'generative',
  options?: StructureContentOptions
): Promise<EditorialDocument> => {
  try {
    const response = await api.post<EditorialDocument>('/ai/generate', {
      rawText,
      referenceContext,
      workflow,
      ...(options?.clientId ? { clientId: options.clientId } : {}),
      ...(options?.avoidThemes && options.avoidThemes.length > 0
        ? { avoidThemes: options.avoidThemes }
        : {}),
      ...(options?.seasonalDates && options.seasonalDates.length > 0
        ? { seasonalDates: options.seasonalDates }
        : {}),
    });

    if (!response.data) {
      throw new Error("A API do backend retornou uma resposta vazia.");
    }

    return response.data;
  } catch (error: any) {
    console.error("Erro ao solicitar geração de conteúdo ao backend:", error);
    const message = error.response?.data?.message || error.response?.data?.error || error.message;
    throw new Error(message || "Falha ao gerar o planejamento editorial.");
  }
};

export const refineEditorialBlock = async (params: {
  fieldType: RefineFieldType;
  currentText: string;
  instruction: string;
  clientId?: string | null;
  context?: {
    projectTitle?: string;
    format?: string;
    theme?: string;
    toneOfVoice?: string;
  };
}): Promise<string> => {
  try {
    const response = await api.post<{ refinedText: string }>('/ai/refine-block', params);
    if (!response.data?.refinedText) {
      throw new Error("A IA não retornou um texto refinado.");
    }
    return response.data.refinedText;
  } catch (error: any) {
    console.error("Erro ao refinar bloco com IA:", error);
    const message = error.response?.data?.message || error.response?.data?.error || error.message;
    throw new Error(message || "Falha ao refinar o bloco com IA.");
  }
};
