/** @type {import('tailwindcss').Config} */
export default {
  theme: {
    extend: {
      colors: {
        // 主色：电光蓝
        brand: {
          50: '#EEF3FF',
          100: '#DCE6FF',
          200: '#B9CEFF',
          300: '#8FADFF',
          400: '#5C84FF',
          500: '#2B5BFF',
          600: '#1F49E6',
          700: '#183FC7',
          800: '#1234A3',
          900: '#0E2A80',
        },
        // 点缀色：荧光橙 / 网球黄绿 / 亮紫 / 玫粉
        flame: { 50: '#FFF1EB', 100: '#FFE0D3', 500: '#FF6A3D', 600: '#E8552A' },
        ball: { DEFAULT: '#C6F432', soft: '#F1FBCB', ink: '#1A2E05' },
        grape: { 50: '#F1ECFF', 500: '#7C4DFF', 600: '#6938F0' },
        candy: { 50: '#FFEBF2', 500: '#FF4D8D', 600: '#E83877' },
        // 文本与中性色
        ink: { 900: '#141B2D', 700: '#3D465A', 500: '#6B7488', 400: '#8A93A6', 300: '#AEB5C4' },
        paper: { DEFAULT: '#FFF8EE', soft: '#FFFDF8', deep: '#FBEFDC' },
        line: { DEFAULT: '#EAE3D5', strong: '#D8CFBD' },
        // 语义色：胜 / 平 / 负
        win: { DEFAULT: '#16A34A', soft: '#E8F7EE' },
        draw: { DEFAULT: '#64748B', soft: '#EEF2F6' },
        loss: { DEFAULT: '#DC2626', soft: '#FDECEC' },
        // 奖牌色
        gold: { DEFAULT: '#F5A524', soft: '#FFF4DE', ink: '#8A5A00' },
        silver: { DEFAULT: '#9AA4B2', soft: '#EEF1F5', ink: '#4A5468' },
        bronze: { DEFAULT: '#C2783A', soft: '#FBEDE2', ink: '#7A3F12' },
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"PingFang SC"',
          '"HarmonyOS Sans SC"',
          '"Microsoft YaHei"',
          '"Noto Sans SC"',
          'system-ui',
          'sans-serif',
        ],
        display: [
          '"SF Pro Display"',
          '"Helvetica Neue"',
          '"PingFang SC"',
          '"HarmonyOS Sans SC"',
          '"Microsoft YaHei"',
          'system-ui',
          'sans-serif',
        ],
      },
      borderRadius: {
        card: '20px',
        control: '12px',
      },
      boxShadow: {
        card: '0 1px 2px rgba(20, 27, 45, 0.04), 0 10px 28px rgba(43, 91, 255, 0.08)',
        'card-hover': '0 14px 34px rgba(43, 91, 255, 0.14)',
        pop: '0 16px 40px rgba(20, 27, 45, 0.16)',
      },
      keyframes: {
        'fade-in-up': {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in-down': {
          '0%': { opacity: '0', transform: 'translateY(-10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'pop-in': {
          '0%': { opacity: '0', transform: 'scale(0.96)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
      },
      animation: {
        'fade-in-up': 'fade-in-up 0.35s ease-out both',
        'fade-in-down': 'fade-in-down 0.35s ease-out both',
        'pop-in': 'pop-in 0.2s ease-out both',
      },
    },
  },
  plugins: [],
};
