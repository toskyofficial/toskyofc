/* toskystore — Supabase Auth & Strict Admin Role Guard */
(function () {
  var _sb = null;

  function isConfigured() {
    var cfg = window.TOSKY_CONFIG || {};
    return !!(cfg.supabaseUrl && cfg.supabaseAnonKey && /^https:\/\//.test(cfg.supabaseUrl));
  }

  function getClient() {
    if (!isConfigured()) return null;
    if (_sb) return _sb;
    if (window.supabase && typeof window.supabase.createClient === 'function') {
      _sb = window.supabase.createClient(window.TOSKY_CONFIG.supabaseUrl, window.TOSKY_CONFIG.supabaseAnonKey);
      return _sb;
    }
    return null;
  }

  async function getSessionUser() {
    var sb = getClient();
    if (!sb) return null;
    var res = await sb.auth.getUser();
    return (res && res.data && res.data.user) ? res.data.user : null;
  }

  async function getProfile() {
    var sb = getClient();
    if (!sb) return null;
    var user = await getSessionUser();
    if (!user) return null;
    var q = await sb.from('profiles').select('id, display_name, email, role').eq('id', user.id).single();
    if (q.error || !q.data) {
      return {
        id: user.id,
        display_name: (user.user_metadata && user.user_metadata.display_name) || user.email.split('@')[0],
        email: user.email,
        role: 'member'
      };
    }
    return q.data;
  }

  async function signUp(displayName, email, password) {
    var sb = getClient();
    if (!sb) throw new Error('Supabase belum dikonfigurasi di js/config.js.');
    var res = await sb.auth.signUp({
      email: email,
      password: password,
      options: { data: { display_name: displayName } }
    });
    if (res.error) throw res.error;
    var user = res.data && res.data.user;
    if (user) {
      await sb.from('profiles').upsert({
        id: user.id,
        display_name: displayName,
        email: email,
        role: 'member'
      });
    }
    return user;
  }

  async function signIn(email, password) {
    var sb = getClient();
    if (!sb) throw new Error('Supabase belum dikonfigurasi di js/config.js.');
    var res = await sb.auth.signInWithPassword({ email: email, password: password });
    if (res.error) throw res.error;
    var profile = await getProfile();
    if (profile) {
      TSK.lsSet(TSK.KEYS.session, {
        id: profile.id,
        name: profile.display_name,
        email: profile.email,
        role: profile.role
      });
    }
    return profile;
  }

  async function signOut() {
    var sb = getClient();
    if (sb) { try { await sb.auth.signOut(); } catch (e) {} }
    localStorage.removeItem(TSK.KEYS.session);
  }

  // Strict guard for admin.html: blocks access unless Supabase verifies role === 'admin'
  async function requireAdmin(onAllowed, onDenied) {
    if (!isConfigured()) {
      if (onDenied) onDenied('unconfigured', 'Akses admin dikunci: isi supabaseUrl dan supabaseAnonKey di js/config.js terlebih dahulu.');
      return false;
    }
    var sb = getClient();
    if (!sb) {
      if (onDenied) onDenied('sdk_missing', 'Gagal memuat modul keamanan. Refresh halaman ini.');
      return false;
    }
    try {
      var profile = await getProfile();
      if (!profile) {
        if (onDenied) onDenied('unauth', 'Silakan login dengan akun admin terlebih dahulu.');
        return false;
      }
      if (profile.role !== 'admin') {
        if (onDenied) onDenied('forbidden', 'Akses ditolak. Akun "' + profile.email + '" bukan admin.');
        return false;
      }
      TSK.lsSet(TSK.KEYS.session, {
        id: profile.id,
        name: profile.display_name,
        email: profile.email,
        role: profile.role
      });
      if (onAllowed) onAllowed(profile);
      return true;
    } catch (err) {
      if (onDenied) onDenied('error', 'Tidak dapat memverifikasi akses admin.');
      return false;
    }
  }

  window.TSKAuth = {
    isConfigured: isConfigured,
    getClient: getClient,
    getProfile: getProfile,
    signUp: signUp,
    signIn: signIn,
    signOut: signOut,
    requireAdmin: requireAdmin
  };
})();
