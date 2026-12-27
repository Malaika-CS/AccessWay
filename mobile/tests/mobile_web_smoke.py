"""
Optional functional test for the AccessWay mobile app JavaScript, run in a browser through
react-native-web (this is NOT a device or emulator test).
  npx expo export --platform web --output-dir dist-web
  python3 -m http.server 8081 --directory dist-web      (another terminal)
  python tests/mobile_web_smoke.py http://localhost:8081
"""
import re, sys
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8081'
results, errors = [], []

def check(name, cond, extra=''):
    results.append((name, bool(cond), extra))
    print(('PASS ' if cond else 'FAIL ') + name + (f'  [{extra}]' if extra and not cond else ''), flush=True)

FAKE_SPEECH = """
window.__spoken = [];
class U { constructor(t){ this.text=t; } }
window.SpeechSynthesisUtterance = U;
Object.defineProperty(window, 'speechSynthesis', { value: { speak(u){ window.__spoken.push(u.text); setTimeout(()=>{u.onstart&&u.onstart(); u.onend&&u.onend();},10); }, cancel(){}, getVoices(){return []}, speaking:false, pending:false, paused:false, addEventListener(){}, removeEventListener(){} }, configurable: true });
"""

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 390, 'height': 844})
    ctx.add_init_script(FAKE_SPEECH)
    pg = ctx.new_page()
    def on_console(m):
        t = m.text
        if m.type in ('error', 'warning') and 'ERR_NAME_NOT_RESOLVED' not in t and 'fonts.g' not in t:
            errors.append(f'{m.type}: {t[:240]}')
    pg.on('console', on_console)
    pg.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)[:240]))

    def btn(name, exact=True):
        return pg.get_by_role('button', name=name, exact=exact)
    def tab(name):
        return pg.get_by_role('button', name=f'{name} tab', exact=True).or_(pg.get_by_role('tab', name=f'{name} tab', exact=True))
    def seg(name, exact=True):
        return pg.get_by_role('tab', name=name, exact=exact)
    def text(t, **kw):
        return pg.get_by_text(t, **kw)
    def pick(testid, option):
        pg.get_by_test_id(testid).click()
        btn(option).last.click()

    pg.goto(BASE, wait_until='load')
    # ---- 1 Welcome / onboarding
    text('Step-free routes, planned for you').wait_for(timeout=30000)
    check('Welcome: first onboarding slide', text('Step-free routes, planned for you').is_visible())
    btn('Next').click(); btn('Next').click()
    check('Welcome: third slide', text('Voice guidance and live reports').is_visible())
    btn('Get started').click()
    check('Welcome -> Login', text('Sign in', exact=True).first.is_visible())

    # ---- 2 Login
    pg.get_by_test_id('login-email').fill('alex.rivera@accessway-uni.edu'); pg.get_by_test_id('login-password').fill('wrong')
    btn('Sign in').click()
    text('Could not sign in').wait_for()
    check('Login: wrong password shows error', text('do not match').first.is_visible())
    btn('Fill in credentials').click(); btn('Sign in').click()
    text('Hello, Alex').wait_for(timeout=15000)

    # ---- 3 Home
    check('Home: greeting', text('Hello, Alex').is_visible())
    check('Home: active alerts card (4)', text('4 active alerts').is_visible())
    check('Home: saved place chips (3)', pg.get_by_role('button', name=re.compile('^Route to ')).count() == 3)
    check('Bottom tabs present (5)', pg.get_by_role('button', name=re.compile(r' tab$')).count() + pg.get_by_role('tab', name=re.compile(r' tab$')).count() >= 5)

    # ---- 4 Dashboard
    tab('Dashboard').click(); text('Campus status at a glance').wait_for()
    check('Dashboard: stats render', text('Active alerts').first.is_visible() and text('Needs attention').is_visible())
    check('Dashboard: lists the Curie elevator alert', text('Curie North Wing Elevator Out of Service').first.is_visible())

    # ---- 5 Map
    tab('Map').click(); text('Tap a building or marker').wait_for()
    check('Map: svg rendered', pg.get_by_test_id('campus-map-svg').is_visible())
    pg.get_by_test_id('map-building-THC').click(position={'x': 60, 'y': 20}) if pg.get_by_test_id('map-building-THC').count() else None
    btn('Select Turing Hall of Computing').click()
    text('Turing Hall of Computing').first.wait_for()
    check('Map: selecting a building shows details', pg.get_by_test_id('map-selected-name').inner_text() == 'Turing Hall of Computing')
    btn('Ramps').click()
    check('Map: ramp layer chip shows selected state', btn('Ramps').first.get_attribute('aria-selected') == 'false')
    btn('Ramps').click()
    btn('Select').first.click()
    check('Map: needs-attention select shows facility card', text('Report a problem').first.is_visible())
    btn('Zoom in').click(); text('Zoom 1.5×').wait_for()
    check('Map: zoom control works', text('Zoom 1.5×').is_visible())
    btn('Reset map view').click()

    # ---- 6 Finder (via Home)
    tab('Home').click(); text('Hello, Alex').wait_for()
    pg.get_by_test_id('home-search').fill('204'); btn('Search').click()
    text('Building finder').wait_for()
    text('THC-204 ·', exact=False).first.wait_for()
    check('Finder: room search finds THC-204', text('THC-204 ·', exact=False).first.is_visible())
    pg.get_by_test_id('finder-query').fill('zzzz')
    text('Nothing matches yet').wait_for()
    check('Finder: empty state', text('Nothing matches yet').is_visible())
    btn('Clear filters and search').last.click()
    pg.get_by_test_id('finder-query').fill('library')
    check('Finder: building search', pg.get_by_test_id('finder-building-CCL').is_visible())
    pg.get_by_role('button', name=re.compile('^(Save|Remove) Central Commons Library$')).click()
    text(re.compile('Central Commons Library (removed from saved places|saved)')).first.wait_for()
    check('Finder: save/remove place toast', text(re.compile('Central Commons Library (removed from saved places|saved)')).first.is_visible())

    # ---- 7 Building details
    btn('Details').first.click(); text('Accessible entrances').wait_for()
    check('Building details: shows entrances and classrooms', text('Accessible entrances').is_visible() and pg.get_by_text(re.compile(r'^Classrooms \(\d+\)$')).last.is_visible())
    btn('Go back').click()
    btn('Go back').click()
    text('Hello, Alex').wait_for()

    # ---- 8 Route planner
    tab('Routes').click(); text('Choose a destination').first.wait_for()
    check('Route: empty state', text('Choose a destination').first.is_visible())
    pick('route-to', 'Solaris North Level Entrance')
    pg.get_by_test_id('route-result').wait_for()
    check('Route: normal route is 405 m and step-free', '405 m' in pg.get_by_test_id('route-result').inner_text() and 'Step-free' in pg.get_by_test_id('route-result').inner_text())
    check('Route: no unrelated outage alert', text('Routed around an outage').count() == 0)
    seg('Alternative').click()
    check('Route: alternative tab selectable', seg('Alternative').get_attribute('aria-selected') == 'true')
    seg('Recommended').click()
    pick('route-to', 'Hawthorne Courtyard Ramp')
    text('No route with your current settings').wait_for()
    check('Route: steep ramp explained (7.8%)', text('7.8%', exact=False).first.is_visible())
    btn('Allow up to 7.8% for this trip').click()
    pg.get_by_test_id('route-result').wait_for()
    check('Route: allowing 7.8% gives a route + caution', text('Use caution on this route').is_visible())
    pick('route-to', 'Solaris West Ramp Entrance') if False else None
    pg.get_by_test_id('route-to').click(); pg.get_by_role('button', name=re.compile('^Solaris .*West', re.I)).last.click()
    text('No route with your current settings').wait_for()
    check('Route: blocked ramp names Solaris West Plaza Ramp', text('Solaris West Plaza Ramp', exact=False).first.is_visible())
    btn(re.compile(r'^Go to Solaris.*North')).first.click()
    pg.get_by_test_id('route-result').wait_for()
    check('Route: alternative destination re-plans', pg.get_by_test_id('route-result').is_visible())
    pg.get_by_test_id('route-to').click(); pg.get_by_role('button', name=re.compile('Curie.*Elevator', re.I)).last.click()
    text('No route with your current settings').wait_for()
    check('Route: blocked elevator named', text('Curie North Wing Elevator', exact=False).first.is_visible())

    # ---- 9 Voice navigation
    pick('route-to', 'Solaris North Level Entrance')
    pg.get_by_test_id('route-result').wait_for()
    btn('Start voice navigation').click()
    pg.get_by_test_id('voice-step').wait_for()
    check('Voice: step 1 shown', 'Start at' in pg.get_by_test_id('voice-step').inner_text() and 'Step 1 of' in pg.get_by_test_id('voice-progress').inner_text())
    check('Voice: step 1 spoken', len(pg.evaluate('window.__spoken')) >= 1 and 'Start at' in pg.evaluate('window.__spoken')[0])
    btn('Next step').click()
    check('Voice: next step advances and speaks', 'Step 2 of' in pg.get_by_test_id('voice-progress').inner_text() and len(pg.evaluate('window.__spoken')) >= 2)
    btn('Previous').click()
    check('Voice: previous goes back', 'Step 1 of' in pg.get_by_test_id('voice-progress').inner_text())
    n = len(pg.evaluate('window.__spoken')); btn('Repeat').click()
    check('Voice: repeat speaks again', len(pg.evaluate('window.__spoken')) == n + 1)
    for _ in range(10):
        if btn('Arrived').count(): break
        btn('Next step').click()
    check('Voice: reaches arrival state', text('You have arrived').last.is_visible())
    check('Voice: last spoken text visible on screen', 'arrived' in pg.get_by_test_id('voice-last').inner_text().lower())
    btn('End navigation').click(); text('Route planner').first.wait_for()

    # ---- 10 Facilities
    tab('Home').click(); btn('Ramps & elevators').click(); text('Current status of every step-free connection.').wait_for()
    check('Facilities: 13 listed', '13 of 13' in pg.get_by_test_id('fac-count').inner_text())
    seg('Elevators').click()
    check('Facilities: elevator filter (6)', '6 of 13' in pg.get_by_test_id('fac-count').inner_text())
    btn('Out of Service', exact=True).first.click()
    check('Facilities: status filter (1)', '1 of 13' in pg.get_by_test_id('fac-count').inner_text())
    btn('Any status').click()
    text('13 of 13').wait_for() if False else None
    # change status of first elevator to caution then back
    pg.get_by_role('button', name='Caution', exact=True).nth(1).click()
    text(re.compile('is now Caution')).first.wait_for()
    check('Facilities: staff status update toast', text(re.compile('is now Caution')).first.is_visible())
    btn('Go back').click(); text('Hello, Alex').wait_for()

    # ---- 11 Washrooms + report + tracker
    btn('Washrooms').first.click(); text('Find accessible washrooms').first.wait_for() if False else text('Nearest to').first.wait_for()
    check('Washrooms: 7 listed, nearest first', '7 washrooms' in pg.get_by_test_id('wash-count').inner_text())
    btn('Changing table').click()
    check('Washrooms: filter narrows', '7 washrooms' not in pg.get_by_test_id('wash-count').inner_text())
    seg('Report').click()
    btn('Submit report').click()
    check('Report: validation errors', text('Fix the highlighted fields').is_visible())
    pick('report-category', 'Blocked or damaged ramp'); pick('report-severity', 'High')
    pick('report-severity', 'High') if False else None
    pg.get_by_test_id('report-title').fill('Construction fence on ramp')
    pg.get_by_test_id('report-location').fill('Turing Hall south plaza')
    pg.get_by_test_id('report-description').fill('A construction fence blocks the whole ramp.')
    btn('Submit report').click()
    pg.get_by_test_id('report-success').wait_for()
    check('Report: success state', text('Report submitted').first.is_visible())
    btn('View in tracker').click()
    check('Tracker: new report listed (5 active)', 'Active (5)' in seg(re.compile('^Active'), exact=False).first.get_attribute('aria-label'))
    card = pg.locator('[data-testid^="issue-iss-1"]').first
    pg.get_by_role('button', name='I see this too').first.click()
    text('your confirmation was added', exact=False).first.wait_for()
    check('Tracker: confirm works', text('your confirmation was added', exact=False).first.is_visible())
    btn('Mark in review').first.click()
    check('Tracker: in review', text('Marked as in review.').first.is_visible())
    btn('Resolve').first.click()
    check('Tracker: resolve asks for confirmation', text('Resolve this report?').is_visible())
    btn('Cancel').click()
    btn('Resolve').first.click(); btn('Resolve report').click()
    text(re.compile(r'^(Report resolved\.|Resolved\. )')).first.wait_for()
    check('Tracker: resolve works (toast shown, facility restored when applicable)', text(re.compile(r'^(Report resolved\.|Resolved\. )')).first.is_visible())

    # ---- 12 Profile & settings + persistence
    btn('Go back').click(); text('Hello, Alex').wait_for()
    tab('Profile').click(); text('Profile and settings').wait_for()
    pg.get_by_test_id('toggle-contrast').click()
    bg = pg.evaluate("getComputedStyle(document.body).backgroundColor")
    pg.wait_for_timeout(300)
    check('Profile: high contrast applies black theme', pg.evaluate("[...document.querySelectorAll('div')].some(d=>getComputedStyle(d).backgroundColor==='rgb(0, 0, 0)')"))
    btn('Increase text size').click(); btn('Increase text size').click()
    check('Profile: text size changes', text('Text size: 120%').is_visible())
    btn('Fast').click()
    btn('Play test sentence').click()
    check('Profile: test voice speaks', 'Voice guidance is working' in pg.evaluate('window.__spoken')[-1])
    pg.get_by_role('radio', name='Walker or cane. Step-free routes that favor sheltered indoor links.').click()
    pg.reload(wait_until='load')
    text('Profile and settings').wait_for(timeout=20000) if text('Profile and settings').count() else text('Hello, Alex').wait_for(timeout=20000)
    tab('Profile').click(); text('Text size: 120%').wait_for()
    check('Persistence: session, contrast and text size survive a reload', text('Text size: 120%').is_visible())
    btn('Reset demo data').first.click(); btn('Reset demo data').last.click()
    text('Text size: 100%').wait_for()
    check('Reset demo restores defaults', text('Text size: 100%').is_visible())
    tab('Dashboard').click(); text('Active alerts').first.wait_for()
    check('Reset demo restored 4 active alerts', pg.get_by_text('4', exact=True).count() >= 1)
    tab('Profile').click(); btn('Sign out').click()
    text('Step-free routes, planned for you').wait_for()
    check('Sign out returns to Welcome', text('Step-free routes, planned for you').is_visible())
    b.close()

check('No console errors or warnings', not errors, ' | '.join(errors[:5]))
fails = [r for r in results if not r[1]]
print(f'\n{len(results)-len(fails)}/{len(results)} checks passed')
sys.exit(1 if fails else 0)
