const path = require( 'path' );
const defaultConfig = require( '@wordpress/scripts/config/webpack.config' );
const DependencyExtractionWebpackPlugin = require( '@wordpress/dependency-extraction-webpack-plugin' );

// DataViews 22 needs these, and no WordPress registers them as scripts.
const BUNDLED = [ '@wordpress/kebab-case', '@wordpress/react-inert-value' ];

module.exports = {
    ...defaultConfig,
    plugins: [
        ...defaultConfig.plugins.filter( ( plugin ) => ! ( plugin instanceof DependencyExtractionWebpackPlugin ) ),
        new DependencyExtractionWebpackPlugin( {
            requestToExternal: ( request ) => ( BUNDLED.includes( request ) ? false : undefined ),
        } ),
    ],
    entry: {
        'admin/dashboard':         path.resolve( __dirname, 'assets/admin/dashboard/index.jsx' ),
        'admin/settings':          path.resolve( __dirname, 'assets/admin/settings/index.jsx' ),
        'admin/campaigns':         path.resolve( __dirname, 'assets/admin/campaigns/index.jsx' ),
        'admin/donations':         path.resolve( __dirname, 'assets/admin/donations/index.jsx' ),
        'admin/donors':            path.resolve( __dirname, 'assets/admin/donors/index.jsx' ),
        'admin/forms':             path.resolve( __dirname, 'assets/admin/forms/index.jsx' ),
        'admin/funds':             path.resolve( __dirname, 'assets/admin/funds/index.jsx' ),
        'admin/subscriptions':     path.resolve( __dirname, 'assets/admin/subscriptions/index.jsx' ),
        'admin/tools':             path.resolve( __dirname, 'assets/admin/tools/index.jsx' ),
        'admin/addons':            path.resolve( __dirname, 'assets/admin/addons/index.jsx' ),
        'admin/onboarding':        path.resolve( __dirname, 'assets/admin/onboarding/index.jsx' ),
        'admin/campaign-blocks':   path.resolve( __dirname, 'assets/admin/campaign-blocks/index.jsx' ),
        'admin/campaign-blocks-ui': path.resolve( __dirname, 'assets/admin/campaign-blocks/editor-ui.js' ),
        'admin/command-palette':   path.resolve( __dirname, 'assets/admin/command-palette/index.jsx' ),
        'donation-form/runtime':   path.resolve( __dirname, 'assets/donation-form/runtime.jsx' ),
        'donor-portal/index':      path.resolve( __dirname, 'assets/donor-portal/index.jsx' ),
    },
    output: {
        ...defaultConfig.output,
        path: path.resolve( __dirname, 'build' ),
        filename: '[name]/index.js',
    },
    module: {
        ...defaultConfig.module,
        rules: [
            {
                enforce: 'pre',
                test: /node_modules[\\/]@gratora[\\/]ui[\\/]dist[\\/].+\.js$/,
                loader: path.resolve( __dirname, 'build-tools/gratoraUiDomain.cjs' ),
            },
            {
                enforce: 'pre',
                test: /node_modules[\\/]@wordpress[\\/](dataviews|interface|ui)[\\/]build-module[\\/].+\.m?js$/,
                loader: path.resolve( __dirname, 'build-tools/bundledPackagesDomain.cjs' ),
            },
            // WordPress's editor script registers the interface store, so the
            // package's components are bundled and its store is left out.
            {
                test: /node_modules[\\/]@wordpress[\\/]interface[\\/]build-module[\\/](store[\\/])?index\.js$/,
                sideEffects: false,
            },
            ...( ( defaultConfig.module && defaultConfig.module.rules ) || [] ),
        ],
    },
    resolve: {
        ...( defaultConfig.resolve || {} ),
        alias: {
            ...( ( defaultConfig.resolve && defaultConfig.resolve.alias ) || {} ),
            react:       'preact/compat',
            'react-dom': 'preact/compat',
        },
    },
};
