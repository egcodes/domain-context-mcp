.PHONY: build test
build:
	mkdir -p package
	npm install
	cp package.json package/package.json && cp -r node_modules package/node_modules && cp -r src/* package/
build-win:
	if not exist package mkdir package
	npm install --omit=dev
	copy package.json package\package.json
	xcopy /E /I /Y node_modules package\node_modules
	xcopy /E /I /Y src package
test:
	npm install
	npm test