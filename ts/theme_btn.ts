export function attachToggleThemeButton() {
    document.getElementById('option-toggle-theme')?.addEventListener('click', () => {
        const root = document.documentElement;
        root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    });
}
