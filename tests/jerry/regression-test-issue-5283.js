// Copyright JS Foundation and other contributors, http://js.foundation
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

var victim = new Array(100);
for (var i = 0; i < 100; i++) victim[i] = 0;
var adjacent;
victim.fill(0x41414141, {
  valueOf: function() {
    victim.length = 4;
    adjacent = new Array(90);
    for (var i = 0; i < 90; i++) adjacent[i] = 0xBBBB0000 + i;
    return 0;
  }
});
for (var i = 0; i < 90; i++) assert(adjacent[i] === 0xBBBB0000 + i);
assert(victim.length === 100);
for (var i = 0; i < 100; i++) assert(victim[i] === 0x41414141);
