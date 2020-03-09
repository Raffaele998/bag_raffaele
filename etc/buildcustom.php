<?php

function buildcustom($user_id) {
	$custom = 'custom.json';
	readfile("../etc/$custom");
}

?>