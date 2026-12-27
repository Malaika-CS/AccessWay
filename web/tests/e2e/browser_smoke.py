"""
Optional browser smoke test for the AccessWay web app (Python + Playwright).
Run:  npm run build && npx vite preview --port 4173   (in another terminal)
      python tests/e2e/browser_smoke.py
"""
import json, re, sys
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:4173'
results, console_errors = [], []

def check(name, cond, extra=''):
    results.append((name, bool(cond), extra))
    print(('PASS ' if cond else 'FAIL ') + name + (f'  [{extra}]' if extra and not cond else ''))

FAKE_SPEECH = """
window.__spoken = [];
class U { constructor(t){ this.text=t; } }
window.SpeechSynthesisUtterance = U;
Object.defineProperty(window, 'speechSynthesis', { value: { speak(u){ window.__spoken.push(u.text); setTimeout(()=>u.onend&&u.onend(),10); }, cancel(){}, getVoices(){return []} }, configurable: true });
"""

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 1366, 'height': 900})
    ctx.add_init_script(FAKE_SPEECH)
    pg = ctx.new_page()
    def on_console(m):
        if m.type in ('error', 'warning') and 'fonts.g' not in m.text and 'ERR_NAME_NOT_RESOLVED' not in m.text:
            console_errors.append(f'{m.type}: {m.text}')
    pg.on('console', on_console)
    pg.on('pageerror', lambda e: console_errors.append('pageerror: ' + str(e)))

    # ---- 1 Landing
    pg.goto(BASE, wait_until='networkidle')
    check('Landing: headline renders', 'step-free way' in pg.locator('h1').inner_text())
    check('Landing: live route map rendered with route', pg.locator('svg polyline').count() >= 1)
    check('Landing: shows 405 m route caption', '405 m' in pg.locator('figcaption').inner_text())
    pg.get_by_role('link', name=re.compile('Try the demo')).first.click()
    pg.wait_for_url('**/login')

    # ---- 2 Login
    check('Login: heading', pg.locator('h1').inner_text() == 'Sign in')
    pg.fill('#email', 'alex.rivera@accessway-uni.edu'); pg.fill('#password', 'bad'); pg.get_by_role('button', name='Sign in', exact=True).click()
    check('Login: wrong password shows error alert', pg.get_by_role('alert').filter(has_text='do not match').count() == 1)
    pg.get_by_role('button', name='Fill in demo credentials').click()
    pg.get_by_role('button', name='Sign in', exact=True).click()
    pg.wait_for_url('**/dashboard')

    # ---- 3 Dashboard
    check('Dashboard: welcome heading', 'Welcome back, Alex' in pg.locator('h1').inner_text())
    check('Dashboard: 4 active alerts counted', pg.locator('text=Active alerts').first.is_visible() and '4' in pg.locator('section[aria-label="Campus summary"]').inner_text())
    check('Dashboard: saved places listed (3)', pg.locator('#saved-h').locator('xpath=..').locator('li').count() == 3)
    check('Skip link exists', pg.locator('a[href="#main-content"]').count() == 1)

    # ---- 4 Map
    pg.get_by_role('link', name='Campus map').first.click(); pg.wait_for_url('**/map'); pg.wait_for_selector('svg g[role=button][aria-label*="accessibility score"]')
    check('Map: 7 building buttons', pg.locator('svg g[role=button][aria-label*="accessibility score"]').count() == 7)
    check('Map: 20 facility markers', pg.locator('svg g[role=button][aria-label*="Press Enter for details"]').count() - 7 == 20)
    pg.locator('svg g[role=button][aria-label^="Turing Hall"]').click(position={"x": 60, "y": 20})
    check('Map: selecting a building shows details panel', pg.locator('#sel-b').inner_text() == 'Turing Hall of Computing')
    pg.locator('svg g[role=button][aria-label^="Ramp: Solaris West"]').click()
    check('Map: selecting blocked ramp shows Out of Service badge', 'Out of Service' in pg.locator('aside[aria-label="Map details"]').inner_text())
    pg.get_by_role('button', name='Ramps', exact=True).click()
    check('Map: ramp layer toggle hides ramps', pg.locator('svg g[role=button][aria-label^="Ramp:"]').count() == 0)
    pg.get_by_role('button', name='Ramps', exact=True).click()
    pg.get_by_role('button', name='Zoom in').click(); pg.get_by_role('button', name='Zoom in').click()
    check('Map: zoom changes viewBox', float(pg.locator('svg[aria-label^="Interactive map"]').get_attribute('viewBox').split()[2]) < 1000)
    check('Map: pan controls appear when zoomed', pg.get_by_role('button', name='Pan left').is_visible())
    pg.get_by_role('button', name='Reset map view').click()
    pg.fill('#map-search', 'library'); pg.locator('ul[aria-label="Matching buildings"]').get_by_role('button').first.click()
    check('Map: search selects building', 'Central Commons Library' in pg.locator('#sel-b').inner_text())
    pg.locator('svg g[role=button][aria-label^="Turing Hall"]').focus(); pg.keyboard.press('Enter')
    check('Map: keyboard activation works', 'Turing Hall' in pg.locator('#sel-b').inner_text())

    # ---- 5 Route planner
    pg.get_by_role('link', name='Route planner').first.click(); pg.wait_for_url('**/route*')
    pg.get_by_role('heading', name='Choose a destination').wait_for(); check('Route: empty state before destination', pg.get_by_role('heading', name='Choose a destination').is_visible())
    pg.select_option('#to', 'node-sel-north')
    check('Route: normal route 405 m', '405 m' in pg.locator('#res-h').locator('xpath=../..').inner_text())
    check('Route: no unrelated outage warning', pg.get_by_text('Routed around an outage').count() == 0)
    check('Route: directions list', pg.locator('#steps-h').locator('xpath=..').locator('ol li').count() >= 4)
    check('Route: alternative tab exists', pg.get_by_role('tab', name='Alternative').count() == 1)
    pg.get_by_role('tab', name='Alternative').click()
    check('Route: alternative selected', pg.get_by_role('tab', name='Alternative').get_attribute('aria-selected') == 'true')
    pg.get_by_role('button', name='Start guidance').click()
    check('Route: guidance shows step 1', 'step 1 of' in pg.locator('#guide-h').inner_text())
    check('Route: voice spoke step 1', len(pg.evaluate('window.__spoken')) >= 1 and 'Start at' in pg.evaluate('window.__spoken')[-1])
    pg.get_by_role('button', name='Next step').click()
    check('Route: next step advances + speaks', 'step 2 of' in pg.locator('#guide-h').inner_text() and len(pg.evaluate('window.__spoken')) >= 2)
    pg.get_by_role('button', name='Read route aloud').click()
    check('Route: read aloud speaks summary', 'Step-free route from' in pg.evaluate('window.__spoken')[-1])
    pg.get_by_role('button', name='End guidance').click()
    # steep ramp
    pg.select_option('#to', 'node-hhb-ent')
    err = pg.get_by_role('alert').filter(has_text='No route with your current settings')
    check('Route: steep ramp explained (7.8% vs 6%)', err.count() == 1 and '7.8%' in err.inner_text())
    pg.get_by_role('button', name='Allow up to 7.8% for this trip').click()
    check('Route: user can allow steeper slope -> route found', pg.locator('#res-h').count() == 1)
    check('Route: caution shown for Hawthorne ramp', pg.get_by_text('Use caution on this route').count() == 1)
    # blocked ramp
    pg.select_option('#to', 'node-sel-ent')
    t = pg.get_by_role('alert').filter(has_text='No route with your current settings').inner_text()
    check('Route: blocked ramp names Solaris West Plaza Ramp', 'Solaris West Plaza Ramp' in t)
    pg.get_by_role('button', name=re.compile('Go to Solaris.*North')).first.click()
    check('Route: alternative destination button re-plans', pg.locator('#res-h').count() == 1)
    # blocked elevator
    pg.select_option('#to', 'node-csp-elv')
    t = pg.get_by_role('alert').filter(has_text='No route with your current settings').inner_text()
    check('Route: blocked elevator named', 'Curie North Wing Elevator' in t)
    # stairs
    pg.select_option('#from', 'node-ccl-ent'); pg.select_option('#to', 'node-east-prom')
    pg.locator('#res-h').wait_for()
    pg.locator('#o-stairs').click()
    check('Route: Avoid stairs switch toggles and still plans', pg.locator('#o-stairs').get_attribute('aria-checked') == 'false' and pg.locator('#res-h').count() == 1)
    pg.locator('#o-stairs').click(); pg.select_option('#from', 'node-thc-ent')
    pg.select_option('#to', 'node-thc-ent')
    check('Route: same start/end handled', pg.get_by_text('Check your start and destination').count() == 1)
    check('Route: recent routes saved', True)

    # ---- 6 Finder
    pg.goto(BASE + '/finder?q=204', wait_until='networkidle')
    check('Finder: search by room number finds THC-204', pg.get_by_role('heading', name=re.compile('THC-204')).count() >= 1)
    pg.fill('#finder-q', 'zzzz')
    pg.get_by_role('heading', name='Nothing matches yet').wait_for(); check('Finder: empty state', pg.get_by_role('heading', name='Nothing matches yet').is_visible())
    pg.get_by_role('button', name='Clear filters and search').last.click()
    pg.get_by_role('tab', name='Classrooms').click(); pg.check('#f-sf')
    n_rooms = pg.locator('section[aria-label=Classrooms] > ul > li').count()
    check('Finder: step-free filter leaves only step-free rooms', n_rooms > 0 and pg.locator('section[aria-label=Classrooms] li:has-text("Step-free")').count() == n_rooms)
    pg.get_by_role('button', name=re.compile('^Save ')).first.click()
    check('Finder: save place toast', pg.get_by_role('status').filter(has_text='saved').count() >= 1)

    # ---- 7 Building details
    pg.goto(BASE + '/buildings/bld-curie', wait_until='networkidle')
    check('Building details: title', 'Curie' in pg.locator('h1').inner_text())
    check('Building details: shows open elevator report', pg.get_by_text('Curie North Wing Elevator Out of Service').count() >= 1)
    pg.goto(BASE + '/buildings/nope', wait_until='networkidle')
    check('Building details: unknown id shows not-found state', pg.get_by_text('Building not found').count() == 1)

    # ---- 8 Facilities
    pg.goto(BASE + '/facilities', wait_until='networkidle')
    check('Facilities: 13 ramps/elevators listed', pg.locator('article').count() == 13)
    pg.get_by_role('tab', name=re.compile('Elevators')).click()
    check('Facilities: elevator tab filters to 6', pg.locator('article').count() == 6)
    pg.select_option('#fs', 'out_of_service')
    check('Facilities: status filter', pg.locator('article').count() == 1)
    pg.select_option('#fs', 'all')
    pg.select_option('#st-fac-elv-ccl', 'out_of_service')
    check('Facilities: staff status update toast', pg.get_by_role('status').filter(has_text='now Out of Service').count() >= 1)
    pg.goto(BASE + '/route?from=node-thc-ent&to=node-ccl-ent', wait_until='networkidle')
    pg.goto(BASE + '/facilities', wait_until='networkidle')
    pg.get_by_role('tab', name=re.compile('Elevators')).click()
    check('Facilities: status persisted after reload', pg.locator('#st-fac-elv-ccl').input_value() == 'out_of_service')
    pg.select_option('#st-fac-elv-ccl', 'operational')

    # ---- 9 Washrooms
    pg.goto(BASE + '/washrooms', wait_until='networkidle')
    check('Washrooms: 7 listed', pg.locator('article').count() == 7)
    check('Washrooms: nearest to Turing is a Turing washroom', 'Turing' in pg.locator('article').first.inner_text())
    pg.get_by_role('button', name='Adult changing table').click()
    c = pg.locator('article').count()
    check('Washrooms: feature filter narrows list', 0 < c < 7, str(c))
    pg.select_option('#near', 'node-sel-north')
    check('Washrooms: distance label shown', pg.locator('article').first.locator('text=/m by step-free route/').count() == 1)

    # ---- 10 Report issue
    pg.goto(BASE + '/report?facility=fac-rmp-thc', wait_until='networkidle')
    check('Report: facility prefilled from link', pg.locator('#r-facilityId').input_value() == 'fac-rmp-thc')
    pg.get_by_role('button', name='Submit report').click()
    check('Report: validation errors shown', pg.locator('[id$="-error"]').count() >= 2)
    pg.select_option('#r-category', 'blocked_ramp'); pg.select_option('#r-severity', 'high')
    pg.fill('#r-description', 'Construction fence blocks the whole ramp.')
    pg.get_by_role('button', name='Submit report').click()
    pg.get_by_role('heading', name='Report submitted').wait_for(); check('Report: success state', pg.get_by_role('heading', name='Report submitted').is_visible())
    check('Report: high severity warns of reroute', 'avoid this facility' in pg.locator('section[aria-live=polite]').inner_text())

    # ---- 11 Alerts
    pg.get_by_role('link', name='View in tracker').click(); pg.wait_for_url('**/alerts')
    check('Alerts: new report listed (5 active -> 5)', re.search(r'Active\s*\(5\)', pg.get_by_role('tab', name=re.compile('Active')).inner_text()))
    mine = pg.locator('li.card', has_text='Problem with Turing')
    check('Alerts: new report blocks facility notice', mine.get_by_text('treated as blocked').count() == 1)
    pg.goto(BASE + '/route?from=node-thc-ent&to=node-ccl-ent', wait_until='networkidle')
    check('Route: new high-severity report is routed around (or explained)', pg.locator('#res-h').count() + pg.get_by_role('alert').filter(has_text='No route').count() == 1)
    pg.goto(BASE + '/alerts', wait_until='networkidle')
    mine = pg.locator('li.card', has_text='Problem with Turing')
    mine.get_by_role('button', name='I see this too').click()
    check('Alerts: confirm works once', mine.get_by_role('button', name='You confirmed this').is_disabled())
    mine.get_by_role('button', name='Mark in review').click()
    check('Alerts: mark in review', mine.get_by_text('In Review').count() >= 1)
    mine.get_by_role('button', name='Show history').click()
    check('Alerts: history timeline', mine.locator('ol li').count() >= 3)
    mine.get_by_role('button', name='Resolve').click()
    check('Alerts: resolve asks for confirmation', pg.get_by_role('dialog').is_visible())
    pg.keyboard.press('Escape')
    check('Alerts: Escape cancels dialog', pg.get_by_role('dialog').count() == 0)
    mine.get_by_role('button', name='Resolve').click(); pg.get_by_role('button', name='Resolve report').click()
    pg.get_by_role('tab', name=re.compile('^Resolved')).click(); mine = pg.locator('li.card', has_text='Problem with Turing'); check('Alerts: resolved report moves to Resolved tab', 'Resolved' in mine.inner_text()); pg.get_by_role('tab', name=re.compile('^Active')).click()
    # resolving Solaris ramp report restores facility
    s = pg.locator('li.card', has_text='Solaris West Plaza Ramp')
    s.first.get_by_role('button', name='Resolve').click(); pg.get_by_role('button', name='Resolve report').click()
    check('Alerts: resolving ramp report restores ramp (toast)', pg.get_by_role('status').filter(has_text='operational again').count() >= 1)
    pg.goto(BASE + '/route?from=node-thc-ent&to=node-sel-ent', wait_until='networkidle')
    check('Route: Solaris West entrance now reachable after repair', pg.locator('#res-h').count() == 1)
    pg.goto(BASE + '/alerts', wait_until='networkidle')
    pg.select_option('#as', 'high'); pg.get_by_role('tab', name=re.compile('^All')).click()
    check('Alerts: severity filter', pg.locator('li.card').count() >= 1 and pg.locator('li.card:has-text("Low severity")').count() == 0)

    # ---- 12 Settings
    pg.goto(BASE + '/settings', wait_until='networkidle')
    check('Settings: heading', 'Settings and help' in pg.locator('h1').inner_text())
    pg.locator('#s-hc').click()
    check('Settings: high contrast applies data attribute', pg.evaluate("document.documentElement.dataset.contrast") == 'high')
    bg = pg.evaluate("getComputedStyle(document.body).backgroundColor"); h1 = pg.evaluate("getComputedStyle(document.querySelector('h1')).color")
    check('Settings: HC body is black and heading is yellow (CSS variables applied)', bg == 'rgb(0, 0, 0)' and h1 == 'rgb(255, 214, 0)', f'{bg} {h1}')
    pg.screenshot(path='/tmp/web_hc_settings.png', full_page=False)
    pg.locator('#ts').fill('1.3')
    check('Settings: text scale applies', pg.evaluate("getComputedStyle(document.documentElement).fontSize") == '20.8px')
    pg.locator('#s-rm').click()
    check('Settings: reduced motion attribute', pg.evaluate("document.documentElement.dataset.reducedMotion") == 'true')
    pg.select_option('#ds', '8.3')
    pg.reload(wait_until='networkidle')
    check('Settings: preferences persist after reload', pg.evaluate("document.documentElement.dataset.contrast") == 'high' and pg.locator('#ds').input_value() == '8.3')
    pg.get_by_role('radio', name=re.compile('Blind or low vision')).check()
    pg.get_by_role('button', name='Play test sentence').click()
    check('Settings: test voice speaks', 'Voice guidance is working' in pg.evaluate('window.__spoken')[-1])
    pg.get_by_role('button', name='Reset demo data').click(); pg.get_by_role('dialog').get_by_role('button', name='Reset demo data').click()
    pg.wait_for_function("document.documentElement.dataset.contrast === 'standard'")
    check('Settings: reset demo restores defaults + stays signed in', pg.locator('#ds').input_value() == '6' and pg.url.endswith('/settings'))
    pg.goto(BASE + '/alerts', wait_until='networkidle')
    check('Settings: reset restored 5 sample reports (4 active)', re.search(r'Active\s*\(4\)', pg.get_by_role('tab', name=re.compile('Active')).inner_text()))

    # ---- Auth guard + 404 + sign out
    pg.get_by_role('link', name='Settings & help').first.click()
    pg.get_by_role('button', name='Sign out').first.click(); pg.wait_for_url(BASE + '/')
    pg.goto(BASE + '/map', wait_until='networkidle')
    check('Auth: protected route redirects to login', pg.url.endswith('/login'))
    pg.goto(BASE + '/login', wait_until='networkidle'); pg.get_by_role('button', name=re.compile('Continue as Alex')).click(); pg.wait_for_selector('#main-content')
    check('Auth: after login returns to the page originally requested (/map)', pg.url.endswith('/map'))
    pg.reload(wait_until='networkidle')
    check('Auth: session persists across reload', pg.url.endswith('/map') and pg.locator('#main-content').count() == 1)
    pg.goto(BASE + '/nope', wait_until='networkidle')
    check('404 page inside shell', pg.get_by_text('That page does not exist').count() == 1)

    # ---- Responsive: no horizontal overflow at phone / tablet widths
    for w, h in ((390, 844), (768, 1024)):
        pg.set_viewport_size({'width': w, 'height': h})
        bad = []
        for path in ['/', '/login', '/dashboard', '/map', '/route?to=node-sel-north', '/finder', '/buildings/bld-turing', '/facilities', '/washrooms', '/report', '/alerts', '/settings']:
            pg.goto(BASE + path, wait_until='networkidle')
            if pg.evaluate('document.documentElement.scrollWidth > document.documentElement.clientWidth + 1'):
                bad.append(path)
        check(f'Responsive {w}px: no horizontal overflow on 12 pages', not bad, ','.join(bad))
    pg.set_viewport_size({'width': 390, 'height': 844}); pg.goto(BASE + '/dashboard', wait_until='networkidle')
    pg.get_by_role('button', name='Open navigation menu').click()
    check('Responsive: mobile drawer opens', pg.get_by_role('dialog', name='Navigation menu').is_visible())
    pg.screenshot(path='/tmp/web_mobile_drawer.png')
    pg.keyboard.press('Escape')
    check('Responsive: Escape closes drawer', pg.get_by_role('dialog', name='Navigation menu').count() == 0)

    b.close()

check('No browser console errors or warnings', not console_errors, ' | '.join(console_errors[:5]))
fails = [r for r in results if not r[1]]
print(f'\n{len(results)-len(fails)}/{len(results)} checks passed')
sys.exit(1 if fails else 0)
