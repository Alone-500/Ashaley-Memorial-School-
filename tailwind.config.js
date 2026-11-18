/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Brand palette (admin + public site)
        violet: '#7B41E0',        // Electric Violet
        'violet-deep': '#512898', // Royal Purple
        lavender: '#E3D8F6',      // Soft Lavender
        ink: '#242831',           // Dark gray text
        'sk-ink': '#242831',
        'sk-soft': '#4a4f5c',
        'sk-purple': '#512898',   // Royal Purple
        'sk-mid': '#7B41E0',      // Electric Violet
        'sk-lilac': '#E3D8F6',    // Soft Lavender
        'sk-gray': '#EEF0F5',     // Cloud Gray
        'sk-dark': '#152458',     // Midnight Navy
        'sk-teal': '#0A7577',     // Digital Teal
        'sk-gold': '#F4C95A',     // Achievement Gold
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
