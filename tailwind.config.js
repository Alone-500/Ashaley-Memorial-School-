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
      },
      fontFamily: {
        display: ['Lora', 'serif'],
        body: ['Karla', 'sans-serif'],
      },
      fontSize: {
        base: ['18px', '1.65'], // deliberately larger base size for readability
      },
    },
  },
  plugins: [],
}
