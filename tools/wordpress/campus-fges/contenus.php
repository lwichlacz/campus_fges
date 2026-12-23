<?php
/**
 * Onglet « Contenus » : l'équipe modifie les textes du campus 3D sans toucher au code.
 *
 * - contenu-base.json (fait par tools/wordpress/build.py) : les textes de départ, tels qu'ils sont dans le code du campus.
 * - option cfges_contenu : seulement ce qui a été changé. « publie » est ce que voient les visiteurs, « brouillon »
 *   ce qui est en cours. Le campus lit GET /wp-json/campus-fges/v1/contenu au chargement (js/contenu.js).
 * - option cfges_contenu_hist : les 30 dernières publications, pour revenir en arrière.
 */
if (!defined('ABSPATH')) exit;

define('CFGES_HIST_MAX', 30);

/** Qui peut modifier les contenus : les éditeurs et les administrateurs. Les réglages et les demandes restent aux administrateurs. */
function cfges_cap_contenu() { return apply_filters('cfges_cap_contenu', 'edit_others_posts'); }

/* =====================================================================
   Lecture
   ===================================================================== */

function cfges_base($refresh = false) {
	$c = get_transient('cfges_base');
	if (!$refresh && is_array($c)) return $c;
	$base = null;
	$campus = cfges_campus_url();
	if ($campus) {
		$r = wp_remote_get($campus . 'contenu-base.json', ['timeout' => 8]);
		if (!is_wp_error($r) && wp_remote_retrieve_response_code($r) === 200) {
			$j = json_decode(wp_remote_retrieve_body($r), true);
			if (is_array($j) && !empty($j['formations']) && !empty($j['lieux'])) $base = $j;
		}
	}
	if (!$base) {
		$j = json_decode((string) @file_get_contents(CFGES_DIR . 'contenu-base.json'), true);
		$base = is_array($j) ? $j : ['formations' => [], 'lieux' => [], 'jeux' => [], 'journees' => [], 'rdv' => [], 'accueil' => ['titre' => '', 'texte' => '', 'anecdotes' => []], 'catalogue' => ''];
	}
	set_transient('cfges_base', $base, 12 * HOUR_IN_SECONDS);
	return $base;
}
function cfges_contenu() {
	$c = get_option('cfges_contenu', []);
	return array_merge(['publie' => [], 'publie_t' => 0, 'publie_par' => '', 'brouillon' => null, 'modif_t' => 0, 'modif_par' => '', 'rev' => 0], is_array($c) ? $c : []);
}
function cfges_hist() { $h = get_option('cfges_contenu_hist', []); return is_array($h) ? $h : []; }

/** La liste des formations (bloc, liens, plaquettes) suit les contenus publiés : noms, ajouts, formations et jeux masqués. */
function cfges_avec_contenus($list) {
	$p = cfges_contenu()['publie'];
	if (!$p) return $list;
	$niv = cfges_niveaux();
	$ov = $p['formations'] ?? [];
	$out = [];
	foreach ($list as $f) {
		$o = $ov[$f['id']] ?? [];
		unset($ov[$f['id']]);
		if (!empty($o['off'])) continue;
		foreach (['name', 'school', 'level', 'url'] as $k) if (!empty($o[$k])) $f[$k] = $o[$k];
		if (!empty($o['level'])) $f['levelLabel'] = $niv[$o['level']] ?? $o['level'];
		if (!empty($f['game'])) {
			$g = $p['jeux'][$f['game']['id'] ?? ''] ?? [];
			if (!empty($g['off'])) $f['game'] = null;
			else foreach (['title', 'dur', 'pitch'] as $k) if (!empty($g[$k])) $f['game'][$k] = $g[$k];
		}
		$out[] = $f;
	}
	// masquée dans le code du campus, réaffichée ici : elle manque dans formations.json, on la reprend des textes de départ
	$base = cfges_base();
	foreach ($base['formations'] as $f) {
		$o = $ov[$f['id']] ?? null;
		if (!$o || !isset($o['off']) || $o['off']) continue;
		$f = array_merge($f, $o); $game = null;
		foreach ($base['jeux'] as $g) if ($g['fid'] === $f['id']) {
			$g = array_merge($g, $p['jeux'][$g['id']] ?? []);
			if (empty($g['off'])) $game = ['id' => $g['id'], 'title' => $g['title'], 'icon' => $g['icon'], 'dur' => $g['dur'], 'pitch' => $g['pitch']];
			break;
		}
		$out[] = ['id' => $f['id'], 'name' => $f['name'], 'school' => $f['school'], 'level' => $f['level'], 'levelLabel' => $niv[$f['level']] ?? '', 'url' => $f['url'], 'game' => $game];
	}
	foreach ($ov as $id => $o) if (!empty($o['neuf']) && empty($o['off']) && !empty($o['name'])) {
		$out[] = ['id' => $id, 'name' => $o['name'], 'school' => $o['school'] ?? 'FGES', 'level' => $o['level'] ?? 'L', 'levelLabel' => $niv[$o['level'] ?? 'L'] ?? '', 'url' => $o['url'] ?? '', 'game' => null];
	}
	return $out;
}
function cfges_niveaux() { return ['prep' => 'Année préparatoire', 'L' => 'Licences et prépas', 'LP' => 'Licence professionnelle', 'M' => 'Masters', 'DU' => "Diplômes d'université"]; }

/* =====================================================================
   Le campus lit les contenus publiés (aucune donnée personnelle)
   ===================================================================== */

add_action('rest_api_init', function () {
	register_rest_route('campus-fges/v1', '/contenu', [
		'methods'             => 'GET',
		'permission_callback' => '__return_true',
		'callback'            => function (WP_REST_Request $req) {
			$c = cfges_contenu();
			$cle = (string) $req->get_param('apercu');
			if ($cle !== '') {
				$bonne = (string) get_transient('cfges_apercu');
				if ($bonne === '' || !hash_equals($bonne, $cle)) $r = cfges_reply(403, ['ok' => false, 'error' => 'Aperçu expiré.']);
				else $r = cfges_reply(200, ['contenu' => (object) ($c['brouillon'] ?? $c['publie'])]);
				$r->header('Cache-Control', 'no-store, private');
				return $r;
			}
			$r = cfges_reply(200, ['maj' => (int) $c['publie_t'], 'contenu' => (object) $c['publie']]);
			$r->header('Cache-Control', 'public, max-age=60');
			return $r;
		},
	]);
});

/* =====================================================================
   Nettoyage : rien n'est enregistré sans passer par ici
   ===================================================================== */

/** Texte simple : pas de balise ni de guillemet droit (le campus écrit ces textes dans ses pages). */
function cfges_t($v, $n) {
	if (!is_scalar($v)) return '';
	$v = str_replace(['<', '>'], ['‹', '›'], wp_check_invalid_utf8((string) $v));
	$v = preg_replace('/"([^"]*)"/u', '« $1 »', $v);
	$v = str_replace('"', '”', $v);
	$v = preg_replace('/[\s\x{00}-\x{1F}\x{7F}]+/u', ' ', $v);
	return mb_substr(trim((string) $v), 0, $n);
}
function cfges_u($v) {
	$v = is_string($v) ? trim($v) : '';
	return preg_match('#^https?://[^\s"\'<>]+$#i', $v) ? esc_url_raw($v, ['http', 'https']) : '';
}
/** Garde les champs prévus, dans l'ordre de $regles : [clé => longueur | 'url' | liste de valeurs | fonction]. */
function cfges_champs($o, $regles) {
	$r = [];
	foreach ($regles as $k => $regle) {
		if (!is_array($o) || !array_key_exists($k, $o)) continue;
		if (is_int($regle)) $r[$k] = cfges_t($o[$k], $regle);
		elseif ($regle === 'url') $r[$k] = cfges_u($o[$k]);
		elseif ($regle === 'oui') { if (!empty($o[$k])) $r[$k] = 1; }
		elseif ($regle === 'visible') $r[$k] = empty($o[$k]) ? 0 : 1;      // 0 : réaffiche une formation masquée dans le code
		elseif (is_array($regle)) { if (in_array($o[$k], $regle, true)) $r[$k] = $o[$k]; }
		else $r[$k] = $regle($o[$k]);
	}
	return $r;
}
function cfges_liste($v, $max, $fn) {
	return array_values(array_filter(array_map($fn, array_slice(array_values(is_array($v) ? $v : []), 0, $max)), function ($x) { return $x !== null; }));
}
function cfges_nettoie($doc) {
	$base = cfges_base();
	$connus = [];
	foreach (['formations', 'lieux', 'jeux', 'journees'] as $s) $connus[$s] = array_column($base[$s] ?? [], null, 'id');
	$out = [];
	if (!is_array($doc)) return $out;

	if (isset($doc['accueil']) && is_array($doc['accueil'])) $out['accueil'] = cfges_champs($doc['accueil'], ['titre' => 80, 'texte' => 260,
		'anecdotes' => function ($v) { return cfges_liste($v, 40, function ($t) { $t = cfges_t($t, 260); return $t === '' ? null : $t; }); }]);
	if (isset($doc['catalogue'])) $out['catalogue'] = cfges_u($doc['catalogue']);
	if (isset($doc['rdv']) && is_array($doc['rdv'])) {
		$out['rdv'] = cfges_liste($doc['rdv'], 40, function ($r) {
			$r = cfges_champs($r, ['date' => 10, 'label' => 80, 'hours' => 60, 'url' => 'url']) + ['date' => '', 'label' => '', 'hours' => '', 'url' => ''];
			return implode('', $r) === '' ? null : $r;
		});
		usort($out['rdv'], function ($a, $b) { return strcmp($a['date'], $b['date']); });
	}
	$regles = [
		'formations' => ['name' => 140, 'school' => ['FGES', 'ISEA', 'EDN'], 'level' => ['prep', 'L', 'LP', 'M', 'DU'], 'place' => ['falise', 'wenov', 'ha'],
			'seats' => function ($v) { return max(0, min(9999, (int) $v)); }, 'rhythm' => 90, 'pitch' => 260, 'url' => 'url',
			'p' => function ($v) { return cfges_liste($v, 12, function ($l) { $l = [cfges_t($l[0] ?? '', 80), cfges_t($l[1] ?? '', 700)]; return $l === ['', ''] ? null : $l; }); },
			'j' => 700, 'a' => 700, 'k' => 300, 'off' => 'visible', 'neuf' => 'oui'],
		'lieux' => ['name' => 90, 'kicker' => 120, 'text' => 900,
			'facts' => function ($v) { return cfges_liste($v, 6, function ($t) { $t = cfges_t($t, 60); return $t === '' ? null : $t; }); },
			'links' => function ($v) { return cfges_liste($v, 8, function ($l) { $l = cfges_champs($l, ['label' => 80, 'url' => 'url']) + ['label' => '', 'url' => '']; return implode('', $l) === '' ? null : $l; }); }],
		'jeux' => ['title' => 70, 'hook' => 160, 'pitch' => 700, 'dur' => 60, 'img' => 'url', 'off' => 'visible'],
		'journees' => ['who' => 40, 'level' => 90, 'pitch' => 200,
			'steps' => function ($v) { return cfges_liste($v, 30, function ($s) { return cfges_champs($s, ['h' => 8, 't' => 400]) + ['h' => '', 't' => '']; }); }, 'off' => 'visible'],
	];
	foreach ($regles as $s => $r) {
		$n = 0;
		foreach ((array) ($doc[$s] ?? []) as $id => $o) {
			$id = (string) $id;
			if (!preg_match('/^[a-z0-9_-]{1,40}$/i', $id) || !is_array($o) || ++$n > 200) continue;
			$c = cfges_champs($o, $r);
			if (isset($connus[$s][$id])) unset($c['neuf']);
			elseif ($s !== 'formations' || empty($c['neuf'])) continue;
			if ($c) $out[$s][$id] = $c;
		}
	}
	return array_filter($out, function ($v) { return $v !== []; }) + (isset($out['rdv']) ? ['rdv' => $out['rdv']] : []);      // une liste de rendez-vous vidée exprès reste vide
}

/** Ce qui empêche de publier, en français. */
function cfges_erreurs($doc) {
	$base = cfges_base(); $e = [];
	$b = [];
	foreach (['formations', 'lieux', 'jeux', 'journees'] as $s) $b[$s] = array_column($base[$s] ?? [], null, 'id');
	if (isset($doc['accueil']['titre']) && $doc['accueil']['titre'] === '') $e[] = 'Accueil : le titre est vide.';
	if (isset($doc['accueil']['texte']) && $doc['accueil']['texte'] === '') $e[] = 'Accueil : la phrase d\'introduction est vide.';
	if (isset($doc['accueil']['anecdotes']) && !$doc['accueil']['anecdotes']) $e[] = 'Accueil : il faut au moins une anecdote.';
	if (isset($doc['catalogue']) && $doc['catalogue'] === '') $e[] = 'Accueil : l\'adresse du catalogue n\'est pas valable.';
	foreach ($doc['rdv'] ?? [] as $r) {
		$n = 'Rendez-vous « ' . ($r['label'] ?: 'sans nom') . ' »';
		$d = DateTime::createFromFormat('!Y-m-d', $r['date']);
		if (!$d || $d->format('Y-m-d') !== $r['date']) $e[] = "$n : la date manque.";
		if ($r['label'] === '') $e[] = "$n : le nom manque.";
		if ($r['url'] === '') $e[] = "$n : l'adresse de la page manque ou n'est pas valable.";
	}
	$visibles = array_filter($b['formations'], function ($f) use ($doc) { return empty($doc['formations'][$f['id']]['off'] ?? $f['off'] ?? 0); });
	if (!$visibles) $e[] = 'Formations : il doit en rester au moins une visible.';
	foreach ($doc['formations'] ?? [] as $id => $o) {
		$f = array_merge($b['formations'][$id] ?? [], $o);
		if (!empty($f['off'])) continue;
		$n = 'Formation « ' . (($f['name'] ?? '') ?: 'sans nom') . ' »';
		foreach (['name' => 'le nom est vide', 'pitch' => 'la phrase d\'accroche est vide', 'url' => 'l\'adresse de la page officielle manque ou n\'est pas valable', 'school' => 'choisis une école', 'level' => 'choisis un niveau', 'place' => 'choisis un lieu'] as $k => $m) if (empty($f[$k])) $e[] = "$n : $m.";
		foreach ($f['p'] ?? [] as $l) if ($l[0] === '' || $l[1] === '') { $e[] = "$n : une étape du programme est incomplète."; break; }
	}
	foreach ($doc['lieux'] ?? [] as $id => $o) {
		$n = 'Lieu « ' . ($b['lieux'][$id]['name'] ?? $id) . ' »';
		if (isset($o['name']) && $o['name'] === '') $e[] = "$n : le nom est vide.";
		if (isset($o['text']) && $o['text'] === '') $e[] = "$n : le texte est vide.";
		foreach ($o['links'] ?? [] as $l) if ($l['label'] === '' || $l['url'] === '') { $e[] = "$n : un lien est incomplet ou son adresse n'est pas valable."; break; }
	}
	foreach ($doc['jeux'] ?? [] as $id => $o) if (empty($o['off'])) {
		$n = 'Mini-jeu « ' . ($b['jeux'][$id]['title'] ?? $id) . ' »';
		foreach (['title' => 'le titre est vide', 'hook' => 'l\'accroche est vide', 'pitch' => 'la présentation est vide', 'dur' => 'la durée est vide'] as $k => $m) if (isset($o[$k]) && $o[$k] === '') $e[] = "$n : $m.";
	}
	foreach ($doc['journees'] ?? [] as $id => $o) if (empty($o['off'])) {
		$n = 'Journée de ' . ($b['journees'][$id]['who'] ?? $id);
		foreach (['who' => 'le prénom est vide', 'level' => 'la formation est vide', 'pitch' => 'la présentation est vide'] as $k => $m) if (isset($o[$k]) && $o[$k] === '') $e[] = "$n : $m.";
		foreach ($o['steps'] ?? [] as $s) if (!preg_match('/^\d{1,2} h \d{2}$/', $s['h']) || $s['t'] === '') { $e[] = "$n : chaque étape demande une heure (ex. 8 h 30) et un texte."; break; }
	}
	return $e;
}

/* =====================================================================
   Actions de l'écran (enregistrer, publier, aperçu, historique)
   ===================================================================== */

function cfges_etat_js() {
	$c = cfges_contenu();
	return [
		'rev'       => (int) $c['rev'],
		'publie'    => (object) $c['publie'],
		'publieLe'  => $c['publie_t'] ? wp_date('j F Y à H:i', $c['publie_t']) : '',
		'publiePar' => $c['publie_par'],
		'brouillon' => $c['brouillon'] === null ? null : (object) $c['brouillon'],
		'modifLe'   => $c['modif_t'] ? wp_date('j F à H:i', $c['modif_t']) : '',
		'modifPar'  => $c['modif_par'],
		'hist'      => array_reverse(array_map(function ($h) { return ['id' => $h['id'], 'le' => wp_date('j F Y à H:i', $h['t']), 'par' => $h['par'], 'doc' => (object) $h['doc']]; }, cfges_hist())),
	];
}
add_action('wp_ajax_cfges_contenu', function () {
	if (!current_user_can(cfges_cap_contenu())) wp_send_json_error(['msg' => 'Tu n\'as pas le droit de modifier les contenus.'], 403);
	if (!check_ajax_referer('cfges_contenu', 'nonce', false)) wp_send_json_error(['msg' => 'Ta session a expiré. Ouvre WordPress dans un autre onglet, reconnecte-toi, puis réessaie : ton travail est toujours à l\'écran.'], 403);
	$op = sanitize_key($_POST['op'] ?? '');
	$c = cfges_contenu();
	$moi = wp_get_current_user()->display_name;

	if (in_array($op, ['enregistrer', 'publier'], true)) {
		if ((int) ($_POST['rev'] ?? -1) !== (int) $c['rev']) wp_send_json_error(['conflit' => true, 'msg' => ($c['modif_par'] ?: 'Quelqu\'un') . ' a modifié les contenus pendant ce temps. Télécharge une copie de ton travail (Historique → Sauvegarde), puis recharge la page.'], 409);
		$brut = (string) wp_unslash($_POST['doc'] ?? '');
		$doc = strlen($brut) > 1500000 ? null : json_decode($brut, true);
		if (!is_array($doc)) wp_send_json_error(['msg' => 'Contenu illisible : rien n\'a été enregistré.'], 400);
		$doc = cfges_nettoie($doc);
		$c['rev']++; $c['modif_t'] = time(); $c['modif_par'] = $moi;
		if ($op === 'enregistrer') $c['brouillon'] = $doc;
		else {
			$err = cfges_erreurs($doc);
			if ($err) wp_send_json_error(['msg' => 'Quelques points à corriger avant de publier :', 'liste' => array_slice($err, 0, 12)], 422);
			$h = cfges_hist();
			if (!$h) $h[] = ['id' => wp_generate_uuid4(), 't' => $c['publie_t'] ?: time(), 'par' => 'Contenu de départ', 'doc' => $c['publie']];
			$h[] = ['id' => wp_generate_uuid4(), 't' => time(), 'par' => $moi, 'doc' => $doc];
			update_option('cfges_contenu_hist', array_slice($h, -CFGES_HIST_MAX), false);
			$c['publie'] = $doc; $c['publie_t'] = time(); $c['publie_par'] = $moi; $c['brouillon'] = null;
		}
		update_option('cfges_contenu', $c, false);
		wp_send_json_success(cfges_etat_js());
	}
	if ($op === 'apercu') {
		$cle = (string) get_transient('cfges_apercu');
		if ($cle === '') $cle = wp_generate_password(32, false);
		set_transient('cfges_apercu', $cle, DAY_IN_SECONDS);
		wp_send_json_success(['url' => add_query_arg('apercu', $cle, cfges_campus_url())]);
	}
	if ($op === 'base') { cfges_base(true); cfges_formations(true); wp_send_json_success([]); }
	wp_send_json_error(['msg' => 'Action inconnue.'], 400);
});

/* =====================================================================
   L'écran (construit par assets/contenus.js)
   ===================================================================== */

add_action('admin_enqueue_scripts', function ($hook) {
	if (strpos($hook, CFGES_PAGE) === false || cfges_onglet() !== 'contenus') return;
	wp_enqueue_style('cfges-contenus', CFGES_URL . 'assets/contenus.css', ['cfges-admin'], CFGES_VERSION);
	wp_enqueue_script('cfges-contenus', CFGES_URL . 'assets/contenus.js', ['media-editor'], CFGES_VERSION, true);
	wp_add_inline_script('cfges-contenus', 'window.CFGES_CONTENUS = ' . wp_json_encode([
		'ajax'       => admin_url('admin-ajax.php'),
		'nonce'      => wp_create_nonce('cfges_contenu'),
		'campus'     => cfges_campus_url(),
		'plaquettes' => html_entity_decode(cfges_tab_url('plaquettes')),
		'base'       => cfges_base(),
		'etat'       => cfges_etat_js(),
	], JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE) . ';', 'before');
}, 20);

function cfges_tab_contenus() {
	echo '<div id="cfges-contenus" class="cc"><p class="cfges-empty">Chargement des contenus…</p></div>';
	echo '<noscript><div class="notice notice-error"><p>Cet écran a besoin de JavaScript.</p></div></noscript>';
}
