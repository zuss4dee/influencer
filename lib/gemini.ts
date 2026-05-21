export interface GeneratedTask {
  dayNumber: number;
  title: string;
  instructions: string;
  format: 'VIDEO' | 'IMAGE' | 'CAROUSEL';
}

/**
 * Calls Gemini API to generate a structured 7-day content calendar.
 * Utilizes a beautiful, non-generic system prompt customized for high-engagement niches.
 * Falls back gracefully to high-quality static templates if GEMINI_API_KEY is missing.
 */
export async function generate7DayPlaybook(niche: string): Promise<GeneratedTask[]> {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey || apiKey === 'placeholder-gemini-key') {
    console.warn('GEMINI_API_KEY is not set. Using high-quality static niche playbook fallback.');
    return getFallbackPlaybook(niche);
  }

  const prompt = `You are a elite social media talent manager and growth strategist.
Create a highly customized, non-generic, high-converting 7-day content consistency plan for a creator in the "${niche}" niche. 

To ensure the highest engagement, structure the tasks to mimic proven viral formats:
- Day 1: A relatable industry myth/truth (VIDEO)
- Day 2: A step-by-step tutorial or high-value tip (CAROUSEL)
- Day 3: A behind-the-scenes look or personal story hook (IMAGE)
- Day 4: A mistake to avoid in this niche (VIDEO)
- Day 5: A checklist or reference guide (CAROUSEL)
- Day 6: An aesthetic, calm workspace or routine snippet (IMAGE)
- Day 7: A direct call-to-action engagement builder (VIDEO)

For each day (Day 1 to Day 7), generate exactly one post task.
Return the result strictly as a valid JSON array of 7 items. Do NOT wrap the JSON in markdown formatting (like \`\`\`json). Return ONLY the raw JSON string.

Each JSON object in the array must contain:
1. "dayNumber": a number from 1 to 7.
2. "title": a short, punchy hook or headline for the post (max 10 words).
3. "instructions": highly actionable, step-by-step instructions on what to film or photograph, what hook to write on the cover screen, and what to write in the caption. Keep it specific to "${niche}".
4. "format": must be exactly one of "VIDEO" (for Reels), "IMAGE" (for single posts), or "CAROUSEL" (for carousel posts).`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
          },
        }),
      }
    );

    if (!response.ok) {
      throw new Error(`Gemini API returned status ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!rawText) {
      throw new Error('Empty response content received from Gemini API.');
    }

    const cleanedText = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
    const tasks: GeneratedTask[] = JSON.parse(cleanedText);

    if (!Array.isArray(tasks) || tasks.length !== 7) {
      throw new Error('Gemini did not return exactly 7 tasks in the array.');
    }

    return tasks;
  } catch (error) {
    console.error('Error generating playbook with Gemini:', error);
    return getFallbackPlaybook(niche);
  }
}

/**
 * Provides highly relevant, non-generic fallback playbooks based on broad niche themes 
 * to guarantee robust system execution.
 */
function getFallbackPlaybook(niche: string): GeneratedTask[] {
  console.log(`Generating fallback playbook for niche: ${niche}`);
  
  const cleanNiche = niche.toLowerCase();
  
  if (cleanNiche.includes('fashion') || cleanNiche.includes('style') || cleanNiche.includes('thrift')) {
    return [
      {
        dayNumber: 1,
        title: '3 Thrift Shop Myths Exposed',
        instructions: 'Film a Reel walking into a thrift store. Overlay text: "3 Lies you believe about thrift shopping in Dublin." In the caption, explain why prices, sizing, and inventory are better than fast fashion.',
        format: 'VIDEO',
      },
      {
        dayNumber: 2,
        title: 'Capsule Wardrobe Formula',
        instructions: 'Create a carousel showing 5 ways to style 1 classic beige trench coat. Use clean, high-contrast photos against a simple wall. In the caption, list the item details and where you bought them.',
        format: 'CAROUSEL',
      },
      {
        dayNumber: 3,
        title: 'My Favorite Style Accessory',
        instructions: 'Post a single high-quality portrait or detail shot of a vintage leather bag or jewelry item. In the caption, tell the story of how you acquired it and why a signature accessory completes a calm look.',
        format: 'IMAGE',
      },
      {
        dayNumber: 4,
        title: 'Stop Dressing For Trends',
        instructions: 'Film a talking-head video sharing your biggest fashion regret from 2025. Hook: "If you buy this style in 2026, stop." Explain how prioritizing personal style over micro-trends saves money and builds confidence.',
        format: 'VIDEO',
      },
      {
        dayNumber: 5,
        title: 'Irish Brand Spotlight Check',
        instructions: 'Create a carousel featuring 3 sustainable independent brands in Ireland. Include high-quality product images and screenshots of their values. Tag them in the caption and ask followers for their favorites.',
        format: 'CAROUSEL',
      },
      {
        dayNumber: 6,
        title: 'Morning Styling Routine',
        instructions: 'Post a calm, aesthetic photo of your closet layout or outfit laid out on a clean bed. Explain your 3-step morning selection ritual to avoid choice fatigue.',
        format: 'IMAGE',
      },
      {
        dayNumber: 7,
        title: 'Rate My Outfit Transition',
        instructions: 'Film a quick transitional Reel changing from comfortable loungewear into a fully styled, casual Dublin evening outfit. Use a clean, rhythmic beat and ask followers to rate the styled outfit 1-10.',
        format: 'VIDEO',
      },
    ];
  }

  // General default playbook for standard niche categories
  return [
    {
      dayNumber: 1,
      title: 'The Hard Truth About My Niche',
      instructions: `Film a Reel sharing the #1 misconception people have about ${niche}. Hook: "The biggest lie they tell you about ${niche}." Explain the reality clearly in your caption.`,
      format: 'VIDEO',
    },
    {
      dayNumber: 2,
      title: '3 Steps to Solve Your Niche Problem',
      instructions: `Create a high-value carousel breaking down a step-by-step solution to a common issue in ${niche}. Use clean visual slides with large text. Detail the steps in the caption.`,
      format: 'CAROUSEL',
    },
    {
      dayNumber: 3,
      title: 'A Behind-the-Scenes Moment',
      instructions: `Post a clean, aesthetic photo showing your actual workspace, tools, or raw setup for ${niche}. Share a short, honest story in the caption about your morning focus.`,
      format: 'IMAGE',
    },
    {
      dayNumber: 4,
      title: 'Stop Making This Huge Mistake',
      instructions: `Film a quick Reel walking through a critical error people make in ${niche}. Hook: "Stop doing this if you want results." Give the replacement habit immediately in the caption.`,
      format: 'VIDEO',
    },
    {
      dayNumber: 5,
      title: 'My Daily Checklist / Tooling',
      instructions: `Create a carousel highlighting 4 essential tools or daily checklist steps that keep you organized in ${niche}. Add screenshots or clear icons. Explain why each tool is non-negotiable.`,
      format: 'CAROUSEL',
    },
    {
      dayNumber: 6,
      title: 'Quiet Consistency Inspiration',
      instructions: 'Share a calm, minimal photo representing your dedication or long-term view of growth. Keep the caption short, grounded, and encouraging for your community.',
      format: 'IMAGE',
    },
    {
      dayNumber: 7,
      title: 'Let\'s Connect: Ask Me Anything',
      instructions: `Film a short Reel inviting your followers to ask you anything about ${niche}. Use an engaging, open pose. Tell them in the caption that you will answer every single question in the comments.`,
      format: 'VIDEO',
    },
  ];
}
