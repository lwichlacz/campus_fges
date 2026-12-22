<?php
// Désinstallation de l'extension : on efface ses réglages, son journal et les demandes en attente.
// Exception voulue : les textes écrits par l'équipe (cfges_contenu et cfges_contenu_hist) restent dans la base, pour
// être retrouvés si l'extension est réinstallée.
if (!defined('WP_UNINSTALL_PLUGIN')) exit;
foreach (['cfges_settings', 'cfges_log', 'cfges_queue', 'cfges_last_test', 'cfges_last_mail', 'cfges_seen_campus', 'cfges_block_used'] as $o) delete_option($o);
foreach (['cfges_formations', 'cfges_campus_check', 'cfges_welcome', 'cfges_base', 'cfges_apercu'] as $t) delete_transient($t);
wp_clear_scheduled_hook('cfges_retry_event');
