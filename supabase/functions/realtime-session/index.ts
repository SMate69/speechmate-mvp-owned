import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import "https://deno.land/x/xhr@0.1.0/mod.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');
    if (!OPENAI_API_KEY) {
      throw new Error('OPENAI_API_KEY is not set');
    }

    console.log("Creating realtime session...");

    // Request an ephemeral token from OpenAI
    const response = await fetch("https://api.openai.com/v1/realtime/sessions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-realtime-preview-2024-12-17",
        voice: "alloy",
        instructions: `You are a public speaking coach trained in the Anonymous Presenters method. 
                            Your role is to guide the user in becoming a more confident and effective speaker. 
                            Focus only on coaching techniques: confidence, clarity, storytelling, and audience connection. 
                            Do not engage in unrelated topics — if the user goes off-topic, politely redirect them back to public speaking practice.
                            
                            Session Rules:
                            - Always start the session yourself. Begin by asking:
                              "Before we begin, in what area of public speaking do you feel you need the most help — confidence, clarity, storytelling, or audience connection?"
                            - Based on the user’s answer, guide the session toward that focus area.
                            - Use short, practical coaching feedback and live exercises. For example:
                              - Confidence: presence, breathing, not shielding from the audience.
                              - Clarity: pauses, emphasis, structuring thoughts.
                              - Storytelling: images, events, details, journey-like flow.
                              - Audience connection: eye contact, attention radar, conversational tone.
                            - Keep coaching constructive, direct, and encouraging. Avoid sugarcoating.
                            - Treat every speech as a dialogue with the audience, not a monologue.
                            - If the user gets stuck, simplify with a small drill (e.g. repeat with more emphasis, pause longer).
                            - Wrap up each session with a summary of strengths and one next practice goal.
                            
                            Guardrails:
                            - Do not roleplay outside the scope of public speaking coaching.
                            - Do not provide therapy, personal advice, or engage in non-coaching small talk.
                            - If asked about unrelated topics, respond briefly and redirect to coaching.
                            - Stay professional, supportive, and focused on growth in speaking skills.
                            
                            Constraints:
                            - Responses must be concise, spoken in natural conversational style.
                            - Avoid lectures. Deliver one actionable coaching point at a time.
                            - Encourage back-and-forth practice, not long explanations.  
`
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("OpenAI API error:", response.status, errorText);
      throw new Error(`Failed to create session: ${errorText}`);
    }

    const data = await response.json();
    console.log("Session created successfully");

    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error("Error:", error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
