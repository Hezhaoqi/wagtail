import { Userbar } from './userbar';

jest.mock('axe-core', () => ({
  configure: jest.fn(),
  registerPlugin: jest.fn(),
  plugins: { wagtailPreview: { add: jest.fn() } },
}));

describe('Userbar checker dialog', () => {
  let userbar;
  let root;

  beforeAll(() => {
    customElements.define('wagtail-userbar', Userbar);
  });

  beforeEach(async () => {
    document.body.innerHTML = `
      <button id="continue">Continue</button>
      <template id="wagtail-userbar-template">
        <div data-wagtail-userbar>
          <div class="w-userbar-nav">
            <button data-wagtail-userbar-trigger>Menu</button>
            <ul role="menu">
              <li><button id="checker-trigger" role="menuitem">Checks</button></li>
            </ul>
          </div>
          <script id="checker-axe-configuration" type="application/json">{"spec":{}}</script>
          <div id="checker-results" data-controller="w-dialog" data-w-dialog-theme-value="floating" aria-hidden="true">
            <div data-w-dialog-target="body"><button>Close</button></div>
          </div>
        </div>
      </template>
    `;

    userbar = document.createElement('wagtail-userbar');
    jest.spyOn(userbar, 'onWindowLoad').mockResolvedValue();
    jest.spyOn(userbar, 'runAxe').mockResolvedValue();
    document.body.appendChild(userbar);
    await userbar.initializeAxe();
    root = userbar.shadowRoot;
    const item = root.getElementById('checker-trigger');
    item.focus();
    item.click();
    // Simulate the menu closing, making the previous item unfocusable.
    item.disabled = true;
    expect(root.activeElement).toBe(root.getElementById('checker-results'));
  });

  afterEach(() => {
    userbar.dialog?.destroy();
    document.body.replaceChildren();
    jest.restoreAllMocks();
  });

  it('returns focus to the menu button when the checks item is hidden', async () => {
    userbar.dialog.hide();
    await Promise.resolve();
    expect(root.activeElement).toBe(userbar.trigger);
  });

  it('respects a different focus target chosen when closing', async () => {
    const target = document.getElementById('continue');
    userbar.dialog.hide();
    target.focus();
    await Promise.resolve();
    expect(document.activeElement).toBe(target);
  });

  it('leaves focus inside the dialog when closing is cancelled', async () => {
    userbar.dialog.on('hide', (event) => event.preventDefault(), {
      once: true,
    });
    userbar.dialog.hide();
    await Promise.resolve();
    expect(root.activeElement).toBe(root.getElementById('checker-results'));
  });
});
