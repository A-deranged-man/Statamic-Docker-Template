<?php
namespace App\Tags;
use Statamic\Tags\Tags;
class SpinningSections extends Tags
{
    /**
     * {{ spinning_sections }}
     *
     * Generates the nested spinning square divs for the hero animation.
     */
    public function index(): string
    {
        $numSections = 25;
        $colors      = ['var(--color-dbs-black)', 'var(--color-theme-primary)'];
        $padding     = (100 / $numSections / 2) . 'vmin';
        $html = '';
        for ($i = 0; $i < $numSections; $i++) {
            $color = $colors[$i % 2];
            $html .= '<div class="spinning-section relative h-full w-full origin-center" style="background:' . $color . '; padding:' . $padding . '">';
        }
        for ($i = 0; $i < $numSections; $i++) {
            $html .= '</div>';
        }
        return $html;
    }
}
