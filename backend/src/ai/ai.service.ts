import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface LlmClient {
  complete(prompt: string, systemPrompt?: string): Promise<string>;
}

@Injectable()
export class AiService implements LlmClient {
  private readonly logger = new Logger(AiService.name);

  constructor(private config: ConfigService) {}

  async complete(prompt: string, systemPrompt?: string): Promise<string> {
    const provider = this.config.get('AI_PROVIDER', 'openai');

    try {
      if (provider === 'anthropic') {
        return await this.callAnthropic(prompt, systemPrompt);
      }
      return await this.callOpenAI(prompt, systemPrompt);
    } catch (error) {
      this.logger.error('AI call failed, returning fallback', error);
      return 'Keep pushing — every session counts! 💪';
    }
  }

  async motivationalNudge(memberName: string, recentActivity: string): Promise<string> {
    const prompt = `Generate a short, motivational message (max 2 sentences) for ${memberName}. Recent activity: ${recentActivity}. Keep it personal and encouraging.`;
    return this.complete(prompt, 'You are a friendly fitness coach. Be concise and upbeat.');
  }

  async weeklyProgressSummary(memberName: string, data: Record<string, unknown>): Promise<string> {
    const prompt = `Summarize this week's fitness progress for trainer review. Member: ${memberName}. Data: ${JSON.stringify(data)}. Keep it to 3-4 bullet points.`;
    return this.complete(prompt, 'You are a fitness analytics assistant. Be clear and data-focused.');
  }

  private async callOpenAI(prompt: string, systemPrompt?: string): Promise<string> {
    const key = this.config.getOrThrow<string>('OPENAI_API_KEY');
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
          { role: 'user', content: prompt },
        ],
        max_tokens: 256,
      }),
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) throw new Error(`OpenAI error: ${response.statusText}`);
    const json = (await response.json()) as {
      choices: Array<{ message: { content: string } }>;
    };
    return json.choices[0]?.message.content ?? '';
  }

  private async callAnthropic(prompt: string, systemPrompt?: string): Promise<string> {
    const key = this.config.getOrThrow<string>('ANTHROPIC_API_KEY');
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 256,
        system: systemPrompt ?? 'You are a helpful fitness assistant.',
        messages: [{ role: 'user', content: prompt }],
      }),
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) throw new Error(`Anthropic error: ${response.statusText}`);
    const json = (await response.json()) as {
      content: Array<{ text: string }>;
    };
    return json.content[0]?.text ?? '';
  }
}
