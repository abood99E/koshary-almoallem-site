
const MENU = {
  "sections": [
    {
      "id": "mains",
      "title": "الأطباق الرئيسية",
      "items": [
        {
          "name": "طبق كشري",
          "desc": "مزيج الأرز والمكرونة والعدس والبصل المقرمش مع صلصة خاصة.",
          "price": 2500,
          "img": "assets/koshary.png"
        },
        {
          "name": "منسف كشري",
          "desc": "حجم عائلي يناسب 4–5 أشخاص.",
          "price": 10000,
          "img": "assets/koshary_family.png"
        },
        {
          "name": "برنج بالدجاج",
          "desc": "أرز مع صدور دجاج متبلة.",
          "price": 4000,
          "img": "assets/rice_chicken.png"
        },
        {
          "name": "برنج عادي",
          "desc": "أرز أبيض سادة.",
          "price": 1000,
          "img": "assets/rice_plain.png"
        },
        {
          "name": "فول",
          "desc": "فول مصري بالطريقة التقليدية.",
          "price": 1500,
          "img": "assets/foul.png"
        },
        {
          "name": "طعمية",
          "desc": "أقراص فلافل مقرمشة.",
          "price": 2000,
          "img": "assets/taamiya.png"
        },
        {
          "name": "فنگر",
          "desc": "بطاطا فنگر مقرمشة.",
          "price": 1000,
          "img": "assets/finger.png"
        }
      ]
    },
    {
      "id": "drinks",
      "title": "المشروبات",
      "items": [
        {
          "name": "بيبسي",
          "desc": "",
          "price": 500,
          "img": "assets/pepsi.png"
        },
        {
          "name": "سڤن آب",
          "desc": "",
          "price": 500,
          "img": "assets/sevenup.png"
        },
        {
          "name": "ميرندا",
          "desc": "",
          "price": 500,
          "img": "assets/mirinda.png"
        },
        {
          "name": "ماء",
          "desc": "",
          "price": 250,
          "img": "assets/water.png"
        }
      ]
    }
  ],
  "info": {
    "name": "كشري المعلم",
    "phone": "0778 103 8124",
    "instagram": "koshary_al_moallem",
    "address": "الموصل – حي المصارف، قرب جامع دكتور سعدي"
  }
};

// Simple price formatter to avoid Intl currency issues on some browsers
function formatPrice(iqd) {
  try {
    return Number(iqd).toLocaleString('ar-IQ') + ' دينار';
  } catch (e) {
    return iqd + ' IQD';
  }
}

function renderMenu(sections) {
  const container = document.getElementById('menu-container');
  container.innerHTML = '';
  sections.forEach(section => {
    const sec = document.createElement('section');
    sec.className = 'menu-section container my-5';
    sec.id = section.id;
    sec.innerHTML = `
      <h2 class="section-title text-center">${section.title}</h2>
      <div class="row g-4 mt-3"></div>`;
    const row = sec.querySelector('.row');
    section.items.forEach(item => {
      const col = document.createElement('div');
      col.className = 'col-12 col-sm-6 col-lg-4';
      col.innerHTML = `
        <div class="card h-100 shadow-sm border-0">
          <img loading="lazy" src="${item.img}" class="card-img-top object-fit-cover" style="height:220px" alt="${item.name}">
          <div class="card-body d-flex flex-column">
            <h5 class="card-title d-flex justify-content-between align-items-start">
              <span>${item.name}</span>
              <span class="badge bg-success fs-6">${formatPrice(item.price)}</span>
            </h5>
            <p class="card-text text-muted mb-4">${item.desc || ''}</p>
            <div class="mt-auto">
              <a class="btn btn-dark w-100" href="https://wa.me/9647781038124?text=${encodeURIComponent('أريد طلب: ' + item.name + ' - السعر: ' + item.price + ' دينار')}" target="_blank" rel="noopener">اطلب عبر واتساب</a>
            </div>
          </div>
        </div>`;
      row.appendChild(col);
    });
    container.appendChild(sec);
  });
}

function applySearch(term) {
  term = term.trim();
  if (!term) return renderMenu(MENU.sections);
  const filtered = MENU.sections
    .map(s => ({ ...s, items: s.items.filter(i => (i.name + ' ' + (i.desc||'')).includes(term)) }))
    .filter(s => s.items.length);
  renderMenu(filtered);
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('brand-name').textContent = MENU.info.name;
  document.getElementById('brand-phone').textContent = MENU.info.phone;
  document.getElementById('brand-addr').textContent = MENU.info.address;
  const ig = document.getElementById('ig-link');
  if (ig) ig.href = 'https://instagram.com/' + MENU.info.instagram;
  renderMenu(MENU.sections);
  const s = document.getElementById('search');
  if (s) s.addEventListener('input', e => applySearch(e.target.value));
});
