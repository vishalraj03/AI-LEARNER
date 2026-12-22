import { supabase } from './supabaseClient';

async function testConnection() {
  const { data, error } = await supabase
    .from('speech_analysis')
    .select('*')
    .limit(1);

  if (error) {
    console.log('Connection error:', error.message);
  } else {
    console.log('Supabase connected successfully!');
    console.log(data);
  }
}

testConnection();