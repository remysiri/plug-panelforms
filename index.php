<?php

/**
 * plug-panelforms: shows the submissions logged by plug-forms in a Panel area.
 *
 * The data comes from the plug-forms Panel API (`/api/plug-forms/...`),
 * so this plugin reads no log files itself. Kirby 6, needs plug-forms 0.2+.
 */
Kirby::plugin(
	name: 'plug/panelforms',
	version: '2.0.0',
	extends: [
		'areas' => [
			'panelforms' => fn () => [
				'label' => 'Web Forms',
				'icon'  => 'email',
				'menu'  => true,
				'link'  => 'webforms',
				'views' => [
					[
						'pattern' => 'webforms/(:any?)',
						'action'  => fn (string|null $form = null) => [
							'component' => 'k-panelforms-view',
							'title'     => 'Web Forms',
							'props'     => [
								'form'      => $form,
								'installed' => class_exists('Plug\Forms\Api'),
							],
						],
					],
				],
			],
		],
	]
);
