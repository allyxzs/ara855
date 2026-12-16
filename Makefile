.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara855 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara855 demo

grafico:
	./bin/ara855 grafico assets/grafico.svg

serve:
	./bin/ara855 serve

assets:
	python3 tools/make_assets.py

check: test
	./bin/ara855 grafico $${TMPDIR:-/tmp}/ara855-grafico-check.svg
	diff assets/grafico.svg $${TMPDIR:-/tmp}/ara855-grafico-check.svg
	./bin/ara855 demo > /dev/null
	./bin/ara855 validar exemplo/projeto-demo.json

clean:
	rm -rf node_modules dist
