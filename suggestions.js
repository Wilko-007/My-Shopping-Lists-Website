const form = document.querySelector('#suggestion-form');
const message = document.querySelector('#suggestion-status');
const submit = form.querySelector('button');
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const suggestion = form.elements.suggestion.value.trim();
  if (!suggestion) {
    message.textContent = 'Please enter a suggestion.';
    return;
  }
  submit.disabled = true;
  message.textContent = 'Sending…';
  try {
    const response = await fetch('https://ukvxtdrjrdjfttpurzoh.supabase.co/rest/v1/website_suggestions', {
      method: 'POST',
      headers: {
        apikey: "sb_publishable_54XKQ7SVWb2MFXm7u21wRA_48oS1kuv",
        'Content-Type': 'application/json',
        Prefer: 'return=minimal'
      },
      body: JSON.stringify({ suggestion })
    });
    if (!response.ok) throw new Error('Submission failed');
    form.reset();
    message.textContent = 'Thanks. Your suggestion was sent privately.';
  } catch {
    message.textContent = 'Your suggestion could not be sent. Please try again.';
  } finally {
    submit.disabled = false;
  }
});
submit.disabled = false;
