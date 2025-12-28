import { createClient } from '@supabase/supabase-js';

// ------------------------------------------------------------------
// WICHTIG: Ersetzen Sie diese Platzhalter mit Ihren Supabase-Daten!
// Sie finden diese unter: Project Settings -> API
// ------------------------------------------------------------------

const SUPABASE_URL = 'https://ptxjwamhpgancbkkfgnb.supabase.co'; 
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB0eGp3YW1ocGdhbmNia2tmZ25iIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjY5MDM5MzgsImV4cCI6MjA4MjQ3OTkzOH0.GPJpkbmMS4_JEzFYiW_S6-G98gHeWyz8O1G8xQF_3RE';

// ------------------------------------------------------------------

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export const checkSupabaseConnection = async () => {
  // Checkt, ob der Placeholder noch drin ist (jetzt nicht mehr)
  if (SUPABASE_URL.includes('ihre-project-url')) {
    console.error("Supabase URL nicht konfiguriert.");
    return false;
  }
  return true;
};