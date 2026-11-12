/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        violet: '#645394',
        'violet-deep': '#443868',
        cream: '#FCEFC0',
        ink: '#211E27',
        'sk-ink': '#21162a',
        'sk-soft': '#574c5e',
        'sk-purple': '#4a2569',
        'sk-dark': '#291439',
        'sk-mid': '#694282',
        'sk-lilac': '#e7dced',
        'sk-cream': '#f8f5ec',
      },
      fontFamily: {
        display: ['Lora', 'serif'],
        body: ['Karla', 'sans-serif'],
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"DM Sans"', 'sans-serif'],
        manrope: ['Manrope', 'sans-serif'],
      },
      fontSize: {
        base: ['18px', '1.65'], // deliberately larger base size for readability
      },
    },
  },
  plugins: [],
}
