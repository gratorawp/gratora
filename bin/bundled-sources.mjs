// Copies the bundled WordPress packages' modules to .cache/bundled as .js, the only script extension make-pot reads.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire( import.meta.url );
const out = path.resolve( '.cache/bundled' );
const dataviews = path.dirname( require.resolve( '@wordpress/dataviews/package.json' ) );

fs.rmSync( out, { recursive: true, force: true } );
for ( const name of [ '@wordpress/dataviews', '@wordpress/interface', '@wordpress/ui' ] ) {
	const root = path.dirname( require.resolve( `${ name }/package.json`, { paths: [ dataviews ] } ) );
	fs.cpSync( path.join( root, 'build-module' ), path.join( out, name ), {
		recursive: true,
		filter: ( src ) => ! src.endsWith( '.map' ),
	} );
}
for ( const file of fs.readdirSync( out, { recursive: true } ) ) {
	if ( file.endsWith( '.mjs' ) ) {
		fs.renameSync( path.join( out, file ), path.join( out, `${ file.slice( 0, -4 ) }.js` ) );
	}
}
