/**
 * 注册资料库代码块支持的语言。
 *
 * Lexical 自带的 `@lexical/code-prism` 只注册了少数语言；WorkBuddy 的语言
 * 下拉覆盖更广，因此这里补齐常用语言。导入顺序即依赖顺序：`jsx` 依赖
 * `javascript`/`markup`，`tsx` 依赖 `jsx`/`typescript`，`scss`/`less`/`sass`
 * 依赖 `css`，`racket` 依赖 `scheme`，`php`/`liquid` 依赖
 * `markup-templating`，`vbnet` 依赖 `basic`。
 *
 * 这些组件通过副作用把语法注册到全局 Prism 实例上，Lexical 的
 * `PrismTokenizer` 会在下一次高亮时直接使用。
 */

// 必须先执行核心，让 `window.Prism` 存在；语言组件是读取全局 Prism 的副作用脚本。
import "prismjs";
import "prismjs/components/prism-markup-templating.js";
import "prismjs/components/prism-basic.js";
import "prismjs/components/prism-clike.js";
import "prismjs/components/prism-markup.js";
import "prismjs/components/prism-css.js";
import "prismjs/components/prism-javascript.js";
import "prismjs/components/prism-typescript.js";
import "prismjs/components/prism-jsx.js";
import "prismjs/components/prism-tsx.js";
import "prismjs/components/prism-c.js";
import "prismjs/components/prism-cpp.js";
import "prismjs/components/prism-csharp.js";
import "prismjs/components/prism-java.js";
import "prismjs/components/prism-kotlin.js";
import "prismjs/components/prism-scala.js";
import "prismjs/components/prism-groovy.js";
import "prismjs/components/prism-dart.js";
import "prismjs/components/prism-objectivec.js";
import "prismjs/components/prism-swift.js";
import "prismjs/components/prism-go.js";
import "prismjs/components/prism-rust.js";
import "prismjs/components/prism-python.js";
import "prismjs/components/prism-ruby.js";
import "prismjs/components/prism-php.js";
import "prismjs/components/prism-perl.js";
import "prismjs/components/prism-lua.js";
import "prismjs/components/prism-r.js";
import "prismjs/components/prism-julia.js";
import "prismjs/components/prism-matlab.js";
import "prismjs/components/prism-fortran.js";
import "prismjs/components/prism-cobol.js";
import "prismjs/components/prism-pascal.js";
import "prismjs/components/prism-fsharp.js";
import "prismjs/components/prism-vbnet.js";
import "prismjs/components/prism-haskell.js";
import "prismjs/components/prism-clojure.js";
import "prismjs/components/prism-lisp.js";
import "prismjs/components/prism-scheme.js";
import "prismjs/components/prism-racket.js";
import "prismjs/components/prism-ocaml.js";
import "prismjs/components/prism-erlang.js";
import "prismjs/components/prism-elixir.js";
import "prismjs/components/prism-gdscript.js";
import "prismjs/components/prism-zig.js";
import "prismjs/components/prism-nasm.js";
import "prismjs/components/prism-verilog.js";
import "prismjs/components/prism-vhdl.js";
import "prismjs/components/prism-glsl.js";
import "prismjs/components/prism-sql.js";
import "prismjs/components/prism-json.js";
import "prismjs/components/prism-yaml.js";
import "prismjs/components/prism-toml.js";
import "prismjs/components/prism-ini.js";
import "prismjs/components/prism-properties.js";
import "prismjs/components/prism-bash.js";
import "prismjs/components/prism-powershell.js";
import "prismjs/components/prism-batch.js";
import "prismjs/components/prism-docker.js";
import "prismjs/components/prism-makefile.js";
import "prismjs/components/prism-cmake.js";
import "prismjs/components/prism-gradle.js";
import "prismjs/components/prism-nginx.js";
import "prismjs/components/prism-hcl.js";
import "prismjs/components/prism-protobuf.js";
import "prismjs/components/prism-graphql.js";
import "prismjs/components/prism-http.js";
import "prismjs/components/prism-diff.js";
import "prismjs/components/prism-liquid.js";
import "prismjs/components/prism-coffeescript.js";
import "prismjs/components/prism-autohotkey.js";
import "prismjs/components/prism-autoit.js";
import "prismjs/components/prism-apex.js";
import "prismjs/components/prism-abap.js";
import "prismjs/components/prism-scss.js";
import "prismjs/components/prism-less.js";
import "prismjs/components/prism-sass.js";
import "prismjs/components/prism-markdown.js";
import "prismjs/components/prism-latex.js";
