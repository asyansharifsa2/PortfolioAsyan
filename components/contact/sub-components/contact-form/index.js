import { loadComponent } from '../../../../js/shared/utils.js';

export async function mountContactForm(container) {
  if (!container) return;

  // 1. Inject HTML
  await loadComponent(container, './components/contact/sub-components/contact-form/contact-form.html');

  // 2. Load CSS
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = './components/contact/sub-components/contact-form/contact-form.css';
  document.head.appendChild(link);

  // 3. Tambahkan custom logic form submit (Formspree AJAX)
  const form = container.querySelector('#portfolio-contact-form');
  const statusEl = container.querySelector('#form-status');
  
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const btn = form.querySelector('button[type="submit"]');
      const originalText = btn.innerHTML;
      btn.innerHTML = 'Mengirim... <i class="fas fa-spinner fa-spin"></i>';
      btn.disabled = true;
      
      try {
        const data = new FormData(form);
        const response = await fetch(form.action, {
          method: form.method,
          body: data,
          headers: {
            'Accept': 'application/json'
          }
        });
        
        if (response.ok) {
          statusEl.innerHTML = 'Pesan Anda berhasil terkirim! Terima kasih.';
          statusEl.style.display = 'block';
          statusEl.style.backgroundColor = 'var(--color-green)';
          statusEl.style.color = '#fff';
          form.reset();
        } else {
          const resData = await response.json();
          if (Object.hasOwn(resData, 'errors')) {
            statusEl.innerHTML = resData.errors.map(error => error.message).join(', ');
          } else {
            statusEl.innerHTML = 'Oops! Terjadi masalah saat mengirim pesan.';
          }
          statusEl.style.display = 'block';
          statusEl.style.backgroundColor = 'var(--color-pink)';
          statusEl.style.color = '#fff';
        }
      } catch (error) {
        statusEl.innerHTML = 'Oops! Terjadi masalah koneksi.';
        statusEl.style.display = 'block';
        statusEl.style.backgroundColor = 'var(--color-red)';
        statusEl.style.color = '#fff';
      }
      
      btn.innerHTML = originalText;
      btn.disabled = false;
      
      // Sembunyikan status setelah 5 detik
      setTimeout(() => {
        statusEl.style.display = 'none';
      }, 5000);
    });
  }
}
