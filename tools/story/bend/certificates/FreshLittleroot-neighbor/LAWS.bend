import Base
import ./Model.bend as Model

law cell_0:
  {Model.cell(9, 11, 20, 20, 12761, 0, False{}) == True{} : Bool}

law cell_1:
  {Model.cell(10, 11, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_1:
  {Model.adjacent(9, 11, 10, 11) == True{} : Bool}

law cell_2:
  {Model.cell(11, 11, 20, 20, 12762, 0, False{}) == True{} : Bool}

law step_2:
  {Model.adjacent(10, 11, 11, 11) == True{} : Bool}

law cell_3:
  {Model.cell(12, 11, 20, 20, 12289, 0, False{}) == True{} : Bool}

law step_3:
  {Model.adjacent(11, 11, 12, 11) == True{} : Bool}

law cell_4:
  {Model.cell(13, 11, 20, 20, 12289, 0, False{}) == True{} : Bool}

law step_4:
  {Model.adjacent(12, 11, 13, 11) == True{} : Bool}

law cell_5:
  {Model.cell(14, 11, 20, 20, 12289, 0, False{}) == True{} : Bool}

law step_5:
  {Model.adjacent(13, 11, 14, 11) == True{} : Bool}

law cell_6:
  {Model.cell(14, 10, 20, 20, 12289, 0, False{}) == True{} : Bool}

law step_6:
  {Model.adjacent(14, 11, 14, 10) == True{} : Bool}

law cell_7:
  {Model.cell(14, 9, 20, 20, 12769, 0, False{}) == True{} : Bool}

law step_7:
  {Model.adjacent(14, 10, 14, 9) == True{} : Bool}

law cell_8:
  {Model.cell(14, 8, 20, 20, 12762, 0, False{}) == True{} : Bool}

law step_8:
  {Model.adjacent(14, 9, 14, 8) == True{} : Bool}
