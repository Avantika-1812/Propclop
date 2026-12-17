import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

const isMissingConfig = !supabaseUrl || !supabaseAnonKey || supabaseUrl.includes('YOUR-PROJECT-ID');

if (isMissingConfig) {
  // Render a visible message instead of letting createClient() throw and blank-screen the app
  document.body.innerHTML = `
    <div style="font-family: sans-serif; max-width: 500px; margin: 80px auto; padding: 24px; border: 1px solid #f0c0c0; border-radius: 12px; background: #fff5f5;">
      <h2 style="color:#b91c1c; margin-top:0;">Supabase isn't configured yet</h2>
      <p>Your <code>.env</code> file is missing or still has placeholder values.</p>
      <ol>
        <li>Run <code>cp .env.example .env</code> in the project folder</li>
        <li>Open <code>.env</code> and paste in your real Supabase Project URL and anon key (from Supabase → Settings → API)</li>
        <li>Stop the dev server (Ctrl+C) and run <code>npm run dev</code> again</li>
      </ol>
    </div>
  `;
  throw new Error('Missing or placeholder Supabase environment variables. See message on page.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);