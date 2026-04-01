require('dotenv').config();
const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const nodemailer = require('nodemailer');

const app = express();
const PORT = process.env.PORT || 5000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

app.use(cors());
app.use(express.json({ limit: '1mb' }));

const secretStore = new Map();

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function templateMap(type) {
  const birthday = {
    t1: {
      label: 'Star of the Day',
      title: 'You Are The Star Today!',
      tone: 'linear-gradient(135deg, #7c3aed, #c084fc)',
      accent: '#8b5cf6',
      intro: 'The universe pauses for this special day.',
      footer: 'May your birthday glow brighter than the sky itself.'
    },
    t2: {
      label: 'Blooming Birthday',
      title: "You're Blooming Beautifully!",
      tone: 'linear-gradient(135deg, #db2777, #fb7185)',
      accent: '#ec4899',
      intro: 'A garden of joy is blooming just for you.',
      footer: 'Wishing you a birthday as graceful and bright as a flower.'
    },
    t3: {
      label: 'Adventure Awaits',
      title: 'Your Next Chapter Begins!',
      tone: 'linear-gradient(135deg, #0ea5e9, #1d4ed8)',
      accent: '#38bdf8',
      intro: 'Every year is a new adventure waiting to be lived.',
      footer: 'May your journey ahead be bold, beautiful, and unforgettable.'
    },
    t4: {
      label: 'Sweet Celebration',
      title: 'Life Is Sweet With You In It!',
      tone: 'linear-gradient(135deg, #f97316, #facc15)',
      accent: '#f59e0b',
      intro: 'Today is sweeter because it belongs to you.',
      footer: 'May every moment be as lovely as cake and candles.'
    },
    t5: {
      label: 'Royal Birthday',
      title: 'Celebrate Like Royalty!',
      tone: 'linear-gradient(135deg, #b45309, #f59e0b)',
      accent: '#d97706',
      intro: 'A royal day deserves a royal celebration.',
      footer: 'Wishing you a birthday fit for a king or queen.'
    }
  };

  const anniversary = {
    a1: {
      label: 'Timeless Love',
      title: 'A Love That Grows Stronger',
      tone: 'linear-gradient(135deg, #7c3aed, #ec4899)',
      accent: '#a855f7',
      intro: 'Some stories only become more beautiful with time.',
      footer: 'Wishing you many more years of love and laughter.'
    },
    a2: {
      label: 'Golden Memories',
      title: 'Golden Moments Together',
      tone: 'linear-gradient(135deg, #eab308, #f59e0b)',
      accent: '#fbbf24',
      intro: 'A golden journey deserves a golden celebration.',
      footer: 'May your memories continue to shine bright.'
    },
    a3: {
      label: 'Forever Together',
      title: 'Forever Starts Here',
      tone: 'linear-gradient(135deg, #db2777, #f472b6)',
      accent: '#f472b6',
      intro: 'Love writes the sweetest chapters when two hearts stay together.',
      footer: 'Here is to every tomorrow that feels like home.'
    },
    a4: {
      label: 'Poetry of Two Hearts',
      title: 'A Poem Written in Love',
      tone: 'linear-gradient(135deg, #14b8a6, #06b6d4)',
      accent: '#2dd4bf',
      intro: 'Every shared moment becomes a line in a beautiful poem.',
      footer: 'May your hearts keep speaking the same language.'
    },
    a5: {
      label: 'Elegant Milestone',
      title: 'A Beautiful Milestone',
      tone: 'linear-gradient(135deg, #f97316, #fb7185)',
      accent: '#fb7185',
      intro: 'Every milestone deserves elegance, warmth, and joy.',
      footer: 'Sending love for the years behind you and those ahead.'
    }
  };

  return type === 'birthday' ? birthday : anniversary;
}

function resolveTheme(template, frontendTheme = {}) {
  return {
    label: frontendTheme.label || template?.label || 'Special Theme',
    title: frontendTheme.title || template?.title || 'A Special Wish',
    tone: frontendTheme.tone || template?.tone || 'linear-gradient(135deg, #7c3aed, #ec4899)',
    accent: frontendTheme.accent || template?.accent || '#8b5cf6',
    intro: frontendTheme.intro || template?.intro || 'A warm message prepared just for you.',
    footer: frontendTheme.footer || template?.footer || 'With love from V_Wishes.'
  };
}

function buildEmailHtml({ occasion, name, years, template, theme, message, secretUrl }) {
  const isBday = occasion === 'birthday';

  const displayTitle = isBday
    ? `Happiest Birthday, ${escapeHtml(name)}!`
    : `Happy Anniversary, ${escapeHtml(name)}!`;

  const subTitle = isBday && years
    ? `Celebrating ${escapeHtml(years)} wonderful years ✨`
    : `Celebrating your special day ✨`;

  const wishingText1 = isBday
    ? `Happiest Birthday ${escapeHtml(name)}!`
    : `Happy Anniversary ${escapeHtml(name)}!`;

  const wishingText2 = isBday
    ? 'Hope this year will bring lots of happiness from V_Wishes 🎁'
    : 'Hope this celebration brings more love, warmth, and memories 🎁';

  const gradient = theme.tone;
  const accent = theme.accent;
  const intro = escapeHtml(theme.intro);
  const footer = escapeHtml(theme.footer);

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,600;0,700;1,600;1,700&family=Nunito:wght@400;600;700;800&display=swap');
    body {
      margin: 0;
      background: #f9f7fc;
      font-family: 'Nunito', sans-serif;
      color: #333;
    }
    .wrap {
      max-width: 600px;
      margin: 0 auto;
      padding: 40px 20px;
      text-align: center;
    }
    .hero-card {
      background: ${gradient};
      border-radius: 24px;
      padding: 50px 20px;
      color: #fff;
      box-shadow:
        0 20px 40px -10px rgba(124, 58, 237, 0.4),
        inset 0 2px 0 rgba(255, 255, 255, 0.6),
        inset 0 -5px 0 rgba(0, 0, 0, 0.15);
      margin-bottom: 28px;
      text-align: center;
    }
    .hero-emojis {
      font-size: 28px;
      margin-bottom: 12px;
      letter-spacing: 4px;
    }
    .hero-card h1 {
      font-family: 'Playfair Display', serif;
      font-size: 32px;
      font-style: italic;
      margin: 15px 0 10px;
      color: #ffffff;
      text-shadow: 1px 2px 4px rgba(0,0,0,0.2);
    }
    .hero-card p {
      font-size: 17px;
      margin: 0;
      color: #ffffff;
      text-shadow: 1px 1px 3px rgba(0,0,0,0.2);
      font-weight: 600;
    }
    .template-chip {
      display: inline-block;
      margin-top: 12px;
      padding: 8px 14px;
      border-radius: 999px;
      background: rgba(255,255,255,0.18);
      color: #fff;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.3px;
    }
    .greeting-box {
      text-align: left;
      background: #ffffff;
      border-radius: 16px;
      padding: 18px 20px;
      margin: 0 0 22px;
      border-left: 6px solid ${accent};
      box-shadow:
        0 12px 24px -6px rgba(139, 92, 246, 0.15),
        inset 0 1px 0 rgba(255, 255, 255, 1),
        0 0 0 1px rgba(139, 92, 246, 0.05);
    }
    .greeting-text {
      font-family: 'Playfair Display', serif;
      font-style: italic;
      font-weight: 700;
      font-size: 22px;
      color: ${accent};
      line-height: 1.6;
    }
    .greeting-sub {
      margin-top: 8px;
      color: #6b7280;
      font-size: 14px;
      font-weight: 600;
    }
    .message-card {
      background: #ffffff;
      border-radius: 14px;
      padding: 18px 24px;
      text-align: left;
      border-left: 6px solid ${accent};
      box-shadow:
        0 12px 24px -6px rgba(139, 92, 246, 0.15),
        inset 0 1px 0 rgba(255, 255, 255, 1),
        0 0 0 1px rgba(139, 92, 246, 0.05);
      margin-bottom: 34px;
      color: #4c1d95;
      font-style: italic;
      font-size: 17px;
      display: flex;
      align-items: center;
    }
    .message-card span {
      margin-right: 12px;
    }
    .cta-container {
      margin-bottom: 28px;
    }
    .cta-button {
      display: inline-block;
      background: ${gradient};
      color: #fff !important;
      text-decoration: none;
      padding: 18px 36px;
      border-radius: 50px;
      font-weight: 800;
      font-size: 18px;
      box-shadow:
        0 12px 24px -6px rgba(139, 92, 246, 0.5),
        inset 0 2px 0 rgba(255,255,255,0.4),
        inset 0 -4px 0 rgba(109, 40, 217, 0.3);
      transition: all 0.2s ease;
      text-shadow: 1px 1px 2px rgba(0,0,0,0.15);
    }
    .footer-text {
      font-size: 14px;
      color: ${accent};
      font-style: italic;
      font-weight: 600;
      line-height: 1.6;
    }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="hero-card">
      <div class="hero-emojis">🎈 🎂 🎈 🎉 🎈</div>
      <h1>${displayTitle} 🎂</h1>
      <p>${subTitle}</p>
      <div class="template-chip">${escapeHtml(template?.label || theme.label)}</div>
    </div>

    <div class="greeting-box">
      <div class="greeting-text">${wishingText1}</div>
      <div class="greeting-sub">${intro}</div>
    </div>

    <div class="message-card">
      <span>💌</span> ${message ? escapeHtml(message) : 'A special wish awaits you...'}
    </div>

    <div class="cta-container">
      <a href="${escapeHtml(secretUrl)}" class="cta-button">
        🎉 Click for Your Special Wish!
      </a>
    </div>

    <div class="footer-text">
      ${footer}<br>
      Click the above link for the special wish 👇
    </div>
  </div>
</body>
</html>`;
}

function gameTypeFor({ occasion, gender }) {
  if (occasion === 'anniversary') return 'ring';
  if (gender === 'male') return 'cricket';
  return 'balloon';
}

const transporter = (process.env.EMAIL_USER && process.env.EMAIL_PASS)
  ? nodemailer.createTransport({
      service: 'gmail',
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
    })
  : nodemailer.createTransport({ jsonTransport: true });

app.get('/api/health', (_req, res) => {
  res.json({ success: true, message: 'V-Wishes backend is running.' });
});

app.post('/api/send-wish', async (req, res) => {
  try {
    const {
      occasion,
      name,
      email,
      age,
      gender,
      message,
      secretWish,
      templateId,
      templateAccent,
      templateTone,
      templateLabel,
      templateTitle,
      templateIntro,
      templateFooter
    } = req.body || {};

    if (!occasion || !name || !email || !templateId) {
      return res.status(400).json({ error: 'Occasion, name, email, and template are required.' });
    }

    const templates = templateMap(occasion);
    const template = templates[templateId] || Object.values(templates)[0];

    const theme = resolveTheme(template, {
      accent: templateAccent,
      tone: templateTone,
      label: templateLabel,
      title: templateTitle,
      intro: templateIntro,
      footer: templateFooter,
    });

    const token = crypto.randomUUID();
    const gameType = gameTypeFor({ occasion, gender });
    const secretUrl = `${FRONTEND_URL}/?token=${encodeURIComponent(token)}`;

    secretStore.set(token, {
      token,
      occasion,
      name,
      email,
      age: age || '',
      gender: gender || '',
      message: message || '',
      secretWish: secretWish || '',
      gameType,
      templateId,
      templateTheme: theme,
      createdAt: new Date().toISOString(),
    });

    const html = buildEmailHtml({
      occasion,
      name,
      years: age,
      template,
      theme,
      message,
      secretUrl
    });

    const subject = occasion === 'birthday'
      ? `Happy Birthday, ${name}!`
      : `Happy Anniversary, ${name}!`;

    const text = [
      subject,
      '',
      message ? `Message: ${message}` : '',
      secretWish ? `Secret wish is locked until the game is won.` : '',
      `Open the secret wish: ${secretUrl}`
    ].filter(Boolean).join('\n');

    await transporter.sendMail({
      from: process.env.EMAIL_USER || 'no-reply@v-wishes.local',
      to: email,
      subject,
      text,
      html,
    });

    res.json({
      success: true,
      message: 'Wish sent successfully.',
      secretUrl
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to send email.' });
  }
});

app.get('/api/secret/:token', (req, res) => {
  const data = secretStore.get(req.params.token);
  if (!data) {
    return res.status(404).json({ error: 'Secret wish not found or expired.' });
  }
  res.json({ success: true, data });
});

app.listen(PORT, () => {
  console.log(`V-Wishes backend running on http://localhost:${PORT}`);
});